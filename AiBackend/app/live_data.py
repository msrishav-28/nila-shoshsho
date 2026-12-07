from datetime import date, datetime, timedelta, timezone
import math
import os
import re
import requests
from app.deadline import provider_timeout

from app.mandi import COMMODITY_ALIASES, MarketError, fetch_mandi_page
from app.cache import cached_data
from app.logging_config import log_failure
from app.met_forecast import near_term_forecast
from app.soil import parse_soil_payload

TIMEOUT = 20
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
CUSTOMER_FORECAST_URL = "https://customer-api.open-meteo.com/v1/forecast"
_MARKET_QUESTION = re.compile(
    r"\b(?:prices?|mandi|market\s*rates?|anaj ke bhav|bazaar ke daam)\b|"
    r"मंडी|भाव|बाजार|बाज़ार|दाम|"
    r"விலை|சந்தை|"
    r"দাম|দর|বাজার|মান্ডি|"
    r"ಬೆಲೆ|ಮಾರುಕಟ್ಟೆ|ಮಂಡಿ|"
    r"ధర|మార్కెట్|మండి|"
    r"വില|വിപണി|മണ്ടി"
)
_WEATHER_QUESTION = re.compile(
    r"\b(?:weather|forecast|rain|raining|rainfall|temperature|storm|humidity|wind)\b|"
    r"\b(?:mausam|mosam|ba[ae]?rish|barasat|baaris|paus|paus padel)\b|"
    r"मौसम|बारिश|वर्षा|बरसात|तापमान|हवामान|पाऊस|"
    r"வானிலை|மழை|வெப்பநிலை|"
    r"আবহাওয়া|বৃষ্টি|তাপমাত্রা|"
    r"ಹವಾಮಾನ|ಮಳೆ|ತಾಪಮಾನ|"
    r"వాతావరణం|వర్షం|ఉష్ణోగ్రత|"
    r"കാലാവസ്ഥ|മഴ|താപനില"
)
_DAILY_QUESTION = re.compile(
    r"\b(?:tomorrow|next week|next \d+ days|this week|will it rain|rain|rainfall|forecast)\b|"
    r"\b(?:kal|parso[n]?|ba[ae]?rish|barasat|paus)\b|"
    r"कल|बारिश|वर्षा|बरसात|पाऊस|மழை|বৃষ্টি|ಮಳೆ|వర్షం|മഴ"
)
_SOIL_QUESTION = re.compile(
    r"\b(?:soil|fertilizer|fertiliser|manure|compost|npk|nitrogen|ph)\b|"
    r"मिट्टी|खाद|उर्वरक|माती|மண்|உரம்|মাটি|সার|ಮಣ್ಣು|ಗೊಬ್ಬರ|నేల|ఎరువు|മണ്ണ്|വളം"
)
_SHORT_TIME_FOLLOW_UP = re.compile(
    r"^(?:(?:and|what about)\s+)?(?:today|tomorrow|this week|next week|kal|parson?|"
    r"आज|कल|परसों|उद्या|நாளை|আগামীকাল|ನಾಳೆ|రేపు|നാളെ)[?।.! ]*$"
)


def fetch_soil_summary(lat, lon):
    try:
        response = requests.get(
            "https://api.openepi.io/soil/property",
            params={
                "lon": lon,
                "lat": lat,
                "depths": ["0-5cm", "0-30cm"],
                "properties": ["phh2o", "nitrogen", "soc", "clay"],
                "values": "mean",
            },
            timeout=provider_timeout(10),
            allow_redirects=False,
        )
        if response.status_code != 200:
            return None
        if "json" not in (response.headers.get("Content-Type") or "").lower():
            return None
        return parse_soil_payload(response.json(), require_complete=False)
    except (requests.RequestException, ValueError, TypeError):
        return None


def _weather_data(kind, params):
    key = os.getenv("OPEN_METEO_API_KEY")
    try:
        response = requests.get(
            CUSTOMER_FORECAST_URL if key else FORECAST_URL,
            params={**params, "apikey": key} if key else params,
            timeout=provider_timeout(TIMEOUT),
            allow_redirects=False,
        )
        response.raise_for_status()
        payload = response.json()
        data = payload.get(kind) if isinstance(payload, dict) else None
        return data if isinstance(data, dict) else None
    except requests.HTTPError as error:
        status = error.response.status_code if error.response is not None else None
        log_failure(f"open_meteo_{kind}", error, status)
    except (requests.RequestException, ValueError, TypeError) as error:
        log_failure(f"open_meteo_{kind}", error)
    return None


def indian_season(month=None):
    month = int(month or datetime.now(timezone(timedelta(hours=5, minutes=30))).month)
    if 6 <= month <= 9:
        return "Kharif"
    if month >= 10 or month <= 2:
        return "Rabi"
    return "Zaid"


def fetch_daily_weather(lat, lon):
    return cached_data(
        "daily-weather",
        [bool(os.getenv("OPEN_METEO_API_KEY")), lat, lon],
        lambda: _daily_weather(lat, lon),
        900,
    )


def _daily_weather(lat, lon):
    daily = _weather_data(
        "daily",
        {
            "latitude": lat,
            "longitude": lon,
            "daily": (
                "temperature_2m_max,temperature_2m_min,precipitation_sum,"
                "wind_speed_10m_max,relative_humidity_2m_max,"
                "relative_humidity_2m_min,et0_fao_evapotranspiration"
            ),
            "forecast_days": 7,
            "timezone": "auto",
        },
    )
    if not daily:
        return None
    dates = daily.get("time") or []
    if not dates:
        return None
    fields = (
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_sum",
        "wind_speed_10m_max",
        "relative_humidity_2m_max",
        "relative_humidity_2m_min",
        "et0_fao_evapotranspiration",
    )
    if not isinstance(dates, list) or len(dates) > 7:
        return None
    try:
        days = [date.fromisoformat(day) for day in dates]
    except (TypeError, ValueError):
        return None
    if any(right - left != timedelta(days=1) for left, right in zip(days, days[1:])):
        return None
    for field in fields:
        values = daily.get(field)
        if not isinstance(values, list) or len(values) != len(dates):
            return None
        if any(
            value is not None
            and (type(value) not in (int, float) or not math.isfinite(value))
            for value in values
        ):
            return None
    return {
        "dates": dates,
        "temp_max": daily.get("temperature_2m_max") or [],
        "temp_min": daily.get("temperature_2m_min") or [],
        "humidity_max": daily.get("relative_humidity_2m_max") or [],
        "humidity_min": daily.get("relative_humidity_2m_min") or [],
        "precipitation": daily.get("precipitation_sum") or [],
        "wind_speed_max": daily.get("wind_speed_10m_max") or [],
        "evapotranspiration": daily.get("et0_fao_evapotranspiration") or [],
        "source": "Open-Meteo",
        "asOf": dates[0],
    }


def fetch_current_weather(lat, lon):
    return cached_data(
        "current-weather",
        [bool(os.getenv("OPEN_METEO_API_KEY")), lat, lon],
        lambda: _current_weather(lat, lon),
        300,
    )


def _current_weather(lat, lon):
    current = _weather_data(
        "current",
        {
            "latitude": lat,
            "longitude": lon,
            "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
            "timezone": "GMT",
        },
    )
    if not current or type(current.get("temperature_2m")) not in (
        int,
        float,
    ):
        return None
    try:
        observation = datetime.strptime(current.get("time"), "%Y-%m-%dT%H:%M").replace(
            tzinfo=timezone.utc
        )
    except (TypeError, ValueError):
        return None
    if abs(datetime.now(timezone.utc) - observation) > timedelta(minutes=90):
        return None
    for field in (
        "temperature_2m",
        "relative_humidity_2m",
        "precipitation",
        "wind_speed_10m",
    ):
        value = current.get(field)
        if value is not None and (
            type(value) not in (int, float) or not math.isfinite(value)
        ):
            return None
    return {
        "temperature": current["temperature_2m"],
        "humidity": current.get("relative_humidity_2m"),
        "precipitation": current.get("precipitation"),
        "windspeed": current.get("wind_speed_10m"),
        "source": "Open-Meteo",
        "asOf": current.get("time"),
    }


def reverse_state(lat, lon):
    try:
        response = requests.get(
            "https://nominatim.openstreetmap.org/reverse",
            params={"lat": lat, "lon": lon, "format": "json"},
            headers={"User-Agent": "NilaShoshsho/1.0 (farmer-companion)"},
            timeout=provider_timeout(TIMEOUT),
        )
        response.raise_for_status()
        address = (response.json() or {}).get("address") or {}
    except (requests.RequestException, ValueError, TypeError):
        return ""
    return address.get("state") or ""


def live_facts(question, profile, plot=None, context=None, history=None):
    text = (question or "").lower()
    chunks = []
    sources = []
    unavailable = []
    context = context or {}
    topic = context.get("topic")
    wants_market = bool(_MARKET_QUESTION.search(text))
    wants_weather = bool(_WEATHER_QUESTION.search(text))
    wants_soil = bool(_SOIL_QUESTION.search(text))
    if not history and not (wants_market or wants_weather or wants_soil):
        wants_market, wants_weather, wants_soil = (
            topic == "market",
            topic == "weather",
            topic == "soil",
        )
    elif history and _SHORT_TIME_FOLLOW_UP.fullmatch(text.strip()):
        for previous_question, _ in reversed(history):
            previous = previous_question.lower()
            if not _SHORT_TIME_FOLLOW_UP.fullmatch(previous):
                wants_market = bool(_MARKET_QUESTION.search(previous))
                wants_weather = bool(_WEATHER_QUESTION.search(previous))
                break
        if not (wants_market or wants_weather):
            wants_weather = topic == "weather"
            wants_market = topic == "market"
    state = context.get("state") if topic == "market" else None
    state = state or (profile or {}).get("state") or ""
    lat = (profile or {}).get("lat") or 0
    lon = (profile or {}).get("lon") or 0
    if isinstance(plot, dict):
        plot_lat = plot.get("lat") or 0
        plot_lon = plot.get("lon") or 0
        if plot_lat or plot_lon:
            lat, lon = plot_lat, plot_lon
    has_location = bool(lat or lon)
    if wants_market:
        records = []
        if state:
            commodity = next(
                (
                    alias
                    for alias in COMMODITY_ALIASES
                    if re.search(rf"\b{alias}\b", text)
                ),
                None,
            )
            if not commodity and topic == "market":
                commodity = context.get("crop")
            if not commodity and isinstance(plot, dict):
                plot_crop = str(plot.get("crop") or "").lower().strip()
                if plot_crop in COMMODITY_ALIASES:
                    commodity = plot_crop
            try:
                rows = fetch_mandi_page(
                    commodity=commodity,
                    state=state,
                    district=context.get("district") if topic == "market" else None,
                    limit=8,
                )["records"]
                records = [
                    row
                    for row in rows
                    if row["asOf"] and row["modal_price"] not in (None, "")
                ]
            except MarketError as error:
                log_failure("agmarknet", error)
        if records:
            chunks.append(f"Dated mandi observations for {state}: {records[:8]}")
            sources.extend(
                {"source": "AGMARKNET via data.gov.in", "asOf": day}
                for day in sorted({r["asOf"] for r in records})
            )
        else:
            unavailable.append("market_prices")
    if wants_weather:
        weather = None
        if has_location:
            if _DAILY_QUESTION.search(text) or _SHORT_TIME_FOLLOW_UP.fullmatch(text):
                weather = fetch_daily_weather(lat, lon)
            elif topic == "weather":
                weather = fetch_daily_weather(lat, lon) or fetch_current_weather(
                    lat, lon
                )
            else:
                weather = fetch_current_weather(lat, lon) or near_term_forecast(
                    lat, lon
                )
        if weather and weather.get("asOf"):
            chunks.append(f"Weather data for the saved location: {weather}")
            sources.append({"source": weather["source"], "asOf": weather["asOf"]})
        else:
            unavailable.append("weather")
    if wants_soil:
        soil = fetch_soil_summary(lat, lon) if has_location else None
        if soil and any(value is not None for value in soil.values()):
            chunks.append(
                f"SoilGrids topsoil estimate for the question location: {soil}. "
                "This is a map estimate and cannot establish field fertilizer rates."
            )
            sources.append({"source": "OpenEPI SoilGrids"})
        else:
            chunks.append(
                "No plot soil estimate is available. Clearly state this, never "
                "infer soil values or fertilizer rates, and suggest a soil test."
            )
    return "\n".join(chunks), sources, unavailable

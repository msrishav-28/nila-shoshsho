from app.live_data import indian_season, live_facts
from app.crop_windows import find_window, windows_for_season


def test_kharif_is_monsoon_months():
    assert indian_season(7) == "Kharif"
    assert indian_season(9) == "Kharif"


def test_rabi_includes_january_and_november():
    assert indian_season(1) == "Rabi"
    assert indian_season(11) == "Rabi"
    assert indian_season(2) == "Rabi"


def test_zaid_is_hot_pre_monsoon():
    assert indian_season(4) == "Zaid"
    assert indian_season(5) == "Zaid"


def test_paddy_has_kharif_window():
    window = find_window("paddy")
    assert window["season"] == "Kharif"
    assert "June" in window["sow_months"]


def test_current_season_windows_are_not_empty():
    assert windows_for_season(indian_season())


def test_will_it_rain_uses_daily_forecast_and_plot_coordinates(monkeypatch):
    calls = []

    def fake_daily(lat, lon):
        calls.append((lat, lon))
        return {
            "dates": ["2026-12-01"],
            "precipitation": [4.2],
            "source": "Open-Meteo",
            "asOf": "2026-12-01",
        }

    monkeypatch.setattr("app.live_data.fetch_daily_weather", fake_daily)
    facts, sources, unavailable = live_facts(
        "Will it rain?",
        {"lat": 0, "lon": 0, "state": ""},
        plot={"lat": 22.57, "lon": 88.36, "crop": "Paddy"},
    )
    assert calls == [(22.57, 88.36)]
    assert "4.2" in facts
    assert sources == [{"source": "Open-Meteo", "asOf": "2026-12-01"}]
    assert unavailable == []


def test_multilingual_weather_and_market_triggers(monkeypatch):
    monkeypatch.setattr(
        "app.live_data.fetch_daily_weather",
        lambda lat, lon: {
            "dates": ["2026-12-01"],
            "source": "Open-Meteo",
            "asOf": "2026-12-01",
        },
    )
    monkeypatch.setattr(
        "app.live_data.fetch_mandi_page",
        lambda **kw: {"records": [{"asOf": "2026-12-01", "modal_price": 2400}]},
    )
    facts_ta, _, unavail_ta = live_facts(
        "இன்று மழை பெய்யுமா?", {"lat": 13.08, "lon": 80.27}
    )
    assert "Open-Meteo" in facts_ta
    assert unavail_ta == []

    facts_bn, _, unavail_bn = live_facts(
        "আজকের বাজার দাম কত?",
        {"state": "West Bengal", "lat": 22.5, "lon": 88.3},
        plot={"crop": "Paddy"},
    )
    assert "2400" in facts_bn
    assert unavail_bn == []


def test_soil_question_uses_soil_summary_with_plot_coordinates(monkeypatch):
    monkeypatch.setattr(
        "app.live_data.fetch_soil_summary",
        lambda lat, lon: {"soil_ph": 6.4, "soil_nitrogen": 0.18},
    )
    facts, sources, unavailable = live_facts(
        "What fertilizer for my soil?",
        {"lat": 0, "lon": 0},
        plot={"lat": 22.57, "lon": 88.36},
    )
    assert "6.4" in facts
    assert {"source": "OpenEPI SoilGrids"} in sources
    assert unavailable == []


def test_market_follow_up_checks_the_selected_state_and_crop(monkeypatch):
    def prices(**filters):
        assert filters["state"] == "Tamil Nadu"
        assert filters["commodity"] == "Rice"
        return {"records": [{"asOf": "2026-12-01", "modal_price": 2400}]}

    monkeypatch.setattr("app.live_data.fetch_mandi_page", prices)
    facts, _, unavailable = live_facts(
        "இதை எப்படி புரிந்துகொள்வது?",
        {"state": "West Bengal"},
        context={"topic": "market", "state": "Tamil Nadu", "crop": "Rice"},
    )
    assert "Tamil Nadu" in facts and "2400" in facts
    assert not unavailable


def test_seed_rate_does_not_require_government_prices(monkeypatch):
    def reject(**_):
        raise AssertionError("A seeding-rate question is not a market lookup")

    monkeypatch.setattr("app.live_data.fetch_mandi_page", reject)
    assert live_facts("What seed rates should I use?", {"state": "West Bengal"}) == (
        "",
        [],
        [],
    )


def test_romanized_weather_and_short_follow_up_use_daily_data(monkeypatch):
    calls = []

    def forecast(lat, lon):
        calls.append((lat, lon))
        return {"source": "Open-Meteo", "asOf": "2026-12-01"}

    monkeypatch.setattr("app.live_data.fetch_daily_weather", forecast)
    profile = {"lat": 22, "lon": 88}
    plot = {"lat": 26, "lon": 81}
    for question, history in (
        ("Kal barish hogi?", []),
        ("What about tomorrow?", [("Will it rain?", "Forecast covers today.")]),
        (
            "Next week?",
            [
                ("Will it rain?", "Forecast covers today."),
                ("What about tomorrow?", "Forecast for tomorrow is clear."),
            ],
        ),
    ):
        _, sources, unavailable = live_facts(
            question, profile, plot=plot, history=history
        )
        assert sources == [{"source": "Open-Meteo", "asOf": "2026-12-01"}]
        assert not unavailable
    assert calls == [(26, 81)] * 3


def test_market_tool_does_not_block_new_questions_when_its_feed_is_down(monkeypatch):
    def reject(**_):
        raise AssertionError("A storage follow-up does not require market prices")

    monkeypatch.setattr("app.live_data.fetch_mandi_page", reject)
    assert live_facts(
        "How should I store the grain?",
        {"state": "Gujarat"},
        context={"topic": "market", "crop": "Rice"},
        history=[("What is the price?", "Price data.")],
    ) == ("", [], [])


def test_missing_forecast_does_not_use_a_current_observation(monkeypatch):
    monkeypatch.setattr("app.live_data.fetch_daily_weather", lambda *args: None)

    def reject(*_):
        raise AssertionError("A current observation cannot answer a forecast question")

    monkeypatch.setattr("app.live_data.fetch_current_weather", reject)
    assert live_facts("Kal barish hogi?", {"lat": 22, "lon": 88}) == (
        "",
        [],
        ["weather"],
    )


def test_missing_soil_estimate_is_reported_to_model(monkeypatch):
    monkeypatch.setattr("app.live_data.fetch_soil_summary", lambda *args: None)
    facts, sources, unavailable = live_facts(
        "What is my soil pH?", {"lat": 22, "lon": 88}
    )
    assert "No plot soil estimate is available" in facts
    assert "suggest a soil test" in facts
    assert not (sources or unavailable)

LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi",
    "ta": "Tamil",
    "bn": "Bengali",
    "kn": "Kannada",
    "te": "Telugu",
    "ml": "Malayalam",
}

_NAMES = {name.casefold(): name for name in LANGUAGES.values()}


def language_name(raw):
    if not isinstance(raw, str):
        return "English"
    language = raw.strip().casefold().replace("_", "-")
    return _NAMES.get(language) or LANGUAGES.get(language.split("-", 1)[0], "English")

import re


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
_VOICE_SCRIPTS = {
    "hi": re.compile(r"[\u0900-\u097f]"),
    "bn": re.compile(r"[\u0980-\u09ff]"),
    "ta": re.compile(r"[\u0b80-\u0bff]"),
    "te": re.compile(r"[\u0c00-\u0c7f]"),
    "kn": re.compile(r"[\u0c80-\u0cff]"),
    "ml": re.compile(r"[\u0d00-\u0d7f]"),
}
_MARATHI_WORDS = {"आहे", "आहेत", "करा", "करावे", "ठेवा", "पाहिजे", "नका", "साठी"}
_HINDI_WORDS = {"है", "हैं", "करें", "रखें", "चाहिए", "लिए"}


def language_name(raw):
    if not isinstance(raw, str):
        return "English"
    language = raw.strip().casefold().replace("_", "-")
    return _NAMES.get(language) or LANGUAGES.get(language.split("-", 1)[0], "English")


def narration_language(answer, fallback, *, mirror=False):
    fallback_name = language_name(fallback)
    fallback_code = next(
        code for code, name in LANGUAGES.items() if name == fallback_name
    )
    if not mirror:
        return fallback_code
    counts = {
        code: len(script.findall(answer)) for code, script in _VOICE_SCRIPTS.items()
    }
    strongest = max(counts.values())
    if not strongest:
        return "en"
    preferred_script = "hi" if fallback_code == "mr" else fallback_code
    code = (
        preferred_script
        if counts.get(preferred_script) == strongest
        else max(counts, key=counts.get)
    )
    if code == "hi":
        words = {word.strip(".,!?।॥:;()") for word in answer.split()}
        marathi, hindi = len(words & _MARATHI_WORDS), len(words & _HINDI_WORDS)
        if marathi > hindi or (marathi == hindi and fallback_code == "mr"):
            return "mr"
    return code

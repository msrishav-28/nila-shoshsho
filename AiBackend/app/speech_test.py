from app.speech import clean_speech_text


def test_clean_speech_text_removes_markdown_and_symbols():
    raw = (
        "## Crop Advice\n"
        "* **Watering:** Drip -> Morning -- avoid midday...\n"
        "See [Portal](https://example.gov.in) for Rs. 1,250.50 support."
    )
    assert (
        clean_speech_text(raw)
        == "Crop Advice. Watering: Drip, Morning, avoid midday. See Portal for Rs. 1,250.50 support."
    )


def test_clean_speech_text_preserves_indian_punctuation_and_rejects_symbol_only():
    assert clean_speech_text("*** --- ### -> ...") == ""
    assert (
        clean_speech_text("धान की खेती\n* सिंचाई -> सुबह करें।")
        == "धान की खेती. सिंचाई, सुबह करें।"
    )

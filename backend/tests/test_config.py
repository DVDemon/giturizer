from archdiscovery.config import Settings


def test_defaults() -> None:
    settings = Settings()
    assert settings.app_name == "archdiscovery"
    assert settings.database_url.startswith("postgresql")
    assert settings.analyzer_workers >= 1


def test_cors_origins_non_empty() -> None:
    assert Settings().cors_origins

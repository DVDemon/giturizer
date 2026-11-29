from pathlib import Path

from archdiscovery.analyzer.syntax.analyze import analyze_syntax
from archdiscovery.pipeline.report import build_report


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def test_java_handler_links_request_response(tmp_path: Path) -> None:
    write(
        tmp_path / "UserController.java",
        '@RestController\n@RequestMapping("/users")\n'
        "class UserController {\n"
        '  @PostMapping("/")\n'
        "  public UserDto create(@RequestBody UserDto dto) { return dto; }\n"
        "}\n"
        "class UserDto { private String name; }\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["java"])
    assert result["handler_links"] == [
        {
            "operation": "POST /users",
            "request": "UserDto",
            "response": "UserDto",
            "source": "ast",
        }
    ]


def test_python_handler_links_response(tmp_path: Path) -> None:
    write(
        tmp_path / "app.py",
        "from pydantic import BaseModel\n"
        "from fastapi import APIRouter\n"
        "router = APIRouter()\n"
        "class User(BaseModel):\n"
        "    name: str\n"
        '@router.get("/users")\n'
        "def get() -> User:\n"
        "    return User(name='x')\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["python"])
    assert result["handler_links"][0]["response"] == "User"


def test_build_report_keeps_only_linked_models() -> None:
    report = build_report(
        technologies=[],
        api_specs=[],
        deployment={},
        data_models=[
            {"name": "User", "source": "ast", "kind": "class", "fields": []},
            {"name": "Unused", "source": "ast", "kind": "class", "fields": []},
        ],
        handler_links=[
            {
                "operation": "GET /users",
                "request": None,
                "response": "User",
                "source": "ast",
            }
        ],
    )
    assert [m["name"] for m in report["data_models"]] == ["User"]
    assert report["data_model_links"] == [
        {"operation": "GET /users", "request": None, "response": "User", "source": "ast"}
    ]

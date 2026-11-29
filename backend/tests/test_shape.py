from pathlib import Path

from archdiscovery.analyzer.syntax.analyze import analyze_syntax


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def shapes(result: dict) -> list[dict]:
    return [m for m in result["data_models"] if m["source"] == "shape"]


def test_python_dict_shape(tmp_path: Path) -> None:
    write(
        tmp_path / "app.py",
        "from fastapi import APIRouter\nrouter = APIRouter()\n"
        '@router.get("/x")\n'
        "def x():\n"
        '    return {"id": 1, "name": "n", "ok": True, "tags": ["a"], "meta": {"k": "v"}}\n',
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["python"])
    s = shapes(result)
    assert s, result["data_models"]
    assert s[0]["kind"] == "shape"
    assert s[0]["confidence"] == "low"
    types = {f["name"]: f["type"] for f in s[0]["fields"]}
    assert types == {
        "id": "integer",
        "name": "string",
        "ok": "boolean",
        "tags": "array",
        "meta": "object",
    }


def test_ts_object_shape(tmp_path: Path) -> None:
    write(
        tmp_path / "app.ts",
        "export function x() {\n"
        "    return { id: 1, name: 'n', active: true, tags: ['a'] };\n"
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["typescript"])
    s = shapes(result)
    assert s, result["data_models"]
    types = {f["name"]: f["type"] for f in s[0]["fields"]}
    assert types == {"id": "number", "name": "string", "active": "boolean", "tags": "array"}


def test_go_map_shape(tmp_path: Path) -> None:
    write(
        tmp_path / "main.go",
        "package main\n"
        'import "encoding/json"\n'
        "func x() {\n"
        '    _ = map[string]interface{}{"id": 1, "name": "n"}\n'
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["go"])
    s = shapes(result)
    assert s, result["data_models"]
    types = {f["name"]: f["type"] for f in s[0]["fields"]}
    assert types == {"id": "integer", "name": "string"}


def test_cpp_userver_shape(tmp_path: Path) -> None:
    write(
        tmp_path / "handler.cpp",
        "#include <userver/formats/json/value_builder.hpp>\n"
        "void x() {\n"
        '    auto obj = formats::json::MakeObject("id", 1, "name", "n");\n'
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["cpp"])
    s = shapes(result)
    assert s, result["data_models"]
    types = {f["name"]: f["type"] for f in s[0]["fields"]}
    assert types == {"id": "number", "name": "string"}


def test_csharp_anonymous_shape(tmp_path: Path) -> None:
    write(
        tmp_path / "Handler.cs",
        "namespace App;\n"
        "public class H {\n"
        '    public object Get() => new { Id = 1, Name = "n" };\n'
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["csharp"])
    s = shapes(result)
    assert s, result["data_models"]
    types = {f["name"]: f["type"] for f in s[0]["fields"]}
    assert types == {"Id": "integer", "Name": "string"}

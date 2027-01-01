"""Sanitize stored editor HTML without changing Markdown or database schemas."""
from __future__ import annotations

from copy import deepcopy

import nh3

TAGS = {
    "p", "div", "span", "br", "strong", "b", "em", "i", "u", "s", "strike", "del",
    "sub", "sup", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li",
    "blockquote", "pre", "code", "hr", "a", "img", "table", "thead", "tbody",
    "tfoot", "tr", "th", "td",
}
CLASSES = {
    "format-underline", "format-underline-secondary", "format-color", "format-color-secondary",
    "format-highlight", "format-highlight-secondary", "markdown-table-wrap",
    *(f"format-size-{size}" for size in range(10, 23)),
}
STYLES = {
    "color", "background-color", "font-size", "font-weight", "font-style", "text-align",
    "text-decoration", "text-decoration-line", "text-decoration-color", "text-decoration-thickness",
    "text-underline-offset", "white-space", "word-break", "overflow-wrap", "line-height",
}


def sanitize_html(value: str) -> str:
    return nh3.clean(
        value, tags=TAGS,
        clean_content_tags={"script", "style", "iframe", "object", "embed", "svg", "math", "template"},
        attributes={"*": {"title", "style"}, "a": {"href", "target"},
                    "img": {"src", "alt"}, "td": {"colspan", "rowspan"},
                    "th": {"colspan", "rowspan"}, "ol": {"start"},
                    "span": {"data-visual-format"}, "code": {"data-language"}},
        allowed_classes={tag: CLASSES for tag in TAGS},
        filter_style_properties=STYLES,
        url_schemes={"http", "https", "mailto"},
    )


def sanitize_writing_state(value: dict) -> dict:
    state = deepcopy(value)
    for key in ("writingDraftHtml", "writingBlockNoteHtml"):
        if key in state:
            bucket = state[key] if isinstance(state[key], dict) else {}
            state[key] = {block: sanitize_html(html) if isinstance(html, str) else ""
                          for block, html in bucket.items()}
    return state

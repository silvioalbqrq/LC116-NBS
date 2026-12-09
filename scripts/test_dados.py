# -*- coding: utf-8 -*-
"""Regressao estrutural da Consulta LC 116 -> NBS (versao unica, a11y basica).

Uso: python scripts/test_dados.py   (integridade dos dados: node --test test/)
"""
from __future__ import annotations

import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
falhas = []


def checar(cond, msg):
    if cond:
        print(f"  ok  {msg}")
    else:
        falhas.append(msg)
        print(f"  FALHA  {msg}")


def ler_rel(nome):
    with open(os.path.join(REPO, nome), encoding="utf-8") as fh:
        return fh.read()


def main() -> int:
    html = ler_rel("index.html")
    app = ler_rel("app.js")
    sw = ler_rel("sw.js")

    print("Estrutura e acessibilidade")
    checar('href="#conteudo"' in html and 'id="conteudo" tabindex="-1"' in html, "skip link -> main focavel")
    checar(html.count("<h2") == 2, "cabecalhos de card em <h2>")
    checar('for="lcSearch"' in html, "busca com <label> associado")
    checar('aria-pressed="true"' in html and html.count('aria-pressed="false"') == 9, "chips com aria-pressed inicial")
    checar("setAttribute('aria-pressed'" in app, "aria-pressed sincronizado nos chips/resultados")
    checar("setAttribute('role', 'button')" in app and "tabindex', '0'" in app, "resultados focaveis por teclado")
    checar('id="lcCount" aria-live="polite"' in html, "contador de resultados em regiao viva")
    checar('name="description"' in html, "meta description presente")
    checar('name="color-scheme" content="light"' in html, "color-scheme light declarado")
    checar("prefers-reduced-motion" in app, "scroll do detalhe respeita reduced-motion")

    print("Busca por desdobro")
    checar("rows.some" in app, "match casa em qualquer registro do subitem (desdobro incluso)")

    print("Versao dos assets")
    versoes = set(re.findall(r'<script defer src="[^"]*\?v=([\w.-]+)"', html)) | {re.search(r'<meta name="asset-v" content="([\w.-]+)"', html).group(1)}
    swv = re.search(r'const VERSION = "([\w.-]+)"', sw).group(1)
    checar(len(versoes) == 1 and swv in versoes, f"versao unica nos assets ({versoes} / sw={swv})")
    checar(html.count("<script defer") == 7, "scripts de dados/app com defer")

    print("Manifest")
    manifest = json.loads(ler_rel("site.webmanifest"))
    checar(manifest.get("start_url") == "./" and manifest.get("scope") == "./",
           "start_url/scope relativos ao subcaminho")

    if falhas:
        print(f"\n{len(falhas)} falha(s).")
        return 1
    print("\nTudo certo.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

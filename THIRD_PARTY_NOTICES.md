# Third-Party Notices, Open-Source Attributions & Intellectual Property Statement

**会行 · HuiXing** ([https://huixing.zalize.com](https://huixing.zalize.com) · [https://github.com/wookat/huixing](https://github.com/wookat/huixing)) respects the intellectual property rights, licenses, and authorship of all upstream open-source repositories, official public datasets, and community contributors.

This document lists the third-party repositories, community references, copyright notices, and applicable license texts referenced or incorporated in HuiXing.

---

## 1. Canada Academic Conference & Visitor Visa Guides / Preflight References

### 1.1 `Yuwangzhi/canada-conference-visa-skill` (MIT License)

- **Repository URL**: [https://github.com/Yuwangzhi/canada-conference-visa-skill](https://github.com/Yuwangzhi/canada-conference-visa-skill)
- **Author / Maintainer**: `@Yuwangzhi` & contributors
- **License**: MIT License
- **How HuiXing references it**:
  - Inspired the browser-local upload preflight rules (file byte cap `<= 4,000,000` bytes for IRCC Secure Account, disallowed `.zip`/`.heic` checks, PDF open-password vs read-only permission distinction, XFA dynamic form / `Please wait...` placeholder checks, mobile scanner metadata warnings, `/Rotate` & mixed orientation warnings, image short-edge resolution checks), independently re-implemented in TypeScript using `pdf-lib` and Web Crypto API (`apps/web/src/lib/visa-upload-preflight.ts`).
  - Referenced the 13 high-frequency student visa pitfalls, 5 agency red lines & communication prompt structure, no-underscore bilingual internship/employment certificate format, and 5-evidence post-submission closing checklist (`packages/playbooks/src/visa-field-guides.ts`, `apps/web/src/lib/document-export.ts`).

**Upstream MIT License & Copyright Notice (verbatim):**

```text
MIT License

Copyright (c) 2026 canada-conference-visa-skill contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

### 1.2 `Taron0323/canada-visitor-visa-skill` (All Rights Reserved by Original Author — Citation & Reference Only)

- **Repository URL**: [https://github.com/Taron0323/canada-visitor-visa-skill](https://github.com/Taron0323/canada-visitor-visa-skill)
- **Author**: `@Taron0323`（鹈鹕哥）
- **License Status**: No open-source license file was declared in the upstream repository at the time of inspection; **all rights to the original repository remain exclusively with `@Taron0323`**.
- **How HuiXing references it**:
  - HuiXing does **not** redistribute or copy verbatim source code, Markdown files, or PDFs from this repository.
  - HuiXing independently authors structured web guides and Word/PDF reference drafts referencing public IRCC / AAAI official rules and conceptual checklists discussed in this repository (4-code anti-confusion table for Special Event Code / Personal Reference Code / VAN / UCI, layered multi-source funding & anti-double-counting principles, sponsor letter tense distinction, low-sensitivity advisor letter principles, and `Proposed / Planned (Unbooked)` flight phrasing), with prominent repository links crediting `@Taron0323`.
  - Users are encouraged to visit the original repository directly for the author's complete original work.

---

### 1.3 AAAI-27 Community Chat Summary (`AAAI-27 参会群聊信息整理`, 2026-12-03)

- **Author / Compiler**: `@pZ7vk` & AAAI-27 Chinese attendee community members
- **License Status**: Community-shared summary; all authorship credit belongs to `@pZ7vk` and participating AAAI-27 attendees.
- **How HuiXing references it**:
  - Referenced public AAAI-27 timeline facts & real-world logistical reminders (Camera-Ready on `proceedings.aaai.org`, early-bird registration fee `$390` & 3-piece registration proof set including clicking "Display Images" before printing email PDFs, VAN reporting deadline `2027-01-10`, `Underline.io` upload deadline `2027-01-16`, foreign payment card & student volunteer caveats, and Chinese university OTA VAT invoice vs overseas hotel English Folio reimbursement tips).

---

## 2. Core Open-Source Conference & University Datasets

### 2.1 `ccfddl/ccf-deadlines` (MIT License)

- **Repository URL**: [https://github.com/ccfddl/ccf-deadlines](https://github.com/ccfddl/ccf-deadlines)
- **License**: MIT License
- **Usage**: Conference metadata catalog (venues, editions, rankings, locations, dates, official URLs).

### 2.2 `roy-tian/cn-universities` (Apache License 2.0)

- **Repository URL**: [https://github.com/roy-tian/cn-universities](https://github.com/roy-tian/cn-universities)
- **License**: Apache-2.0 License
- **Usage**: Base Chinese university names, provinces, cities, and administrative metadata.

### 2.3 `Hipo/university-domains-list` (MIT License)

- **Repository URL**: [https://github.com/Hipo/university-domains-list](https://github.com/Hipo/university-domains-list)
- **License**: MIT License
- **Usage**: Reference academic `.edu` / `.edu.cn` / `.edu.hk` / `.edu.mo` email domain mapping.

---

## 3. Official Government, Public Standards & Open Geo/Data Sources

- **Ministry of Finance of the PRC**: 《因公临时出国经费管理办法》（财行〔2013〕516 号）&《关于调整因公临时出国住宿费标准等有关事项的通知》（财行〔2017〕434 号）
- **Official Embassy / Immigration Portals**: IRCC (`canada.ca`), U.S. Department of State (`travel.state.gov` / `ceac.state.gov`), UK Home Office (`gov.uk`), Embassy of Japan in China (`cn.emb-japan.go.jp`), EU Schengen Visa Policy (`home-affairs.ec.europa.eu`), Singapore ICA (`ica.gov.sg`), Ministry of Foreign Affairs of Brazil (`gov.br/mre`)
- **Live Public APIs & Open Map Data**: ECB / Frankfurter FX, Open-Meteo, Nager.Date, OpenStreetMap (`© OpenStreetMap contributors`, ODbL) / Overpass / OSRM, Wikimedia Commons (individual CC-BY / CC-BY-SA / Public Domain photo attributions displayed inline).

---

## 4. Rights & Takedown Contact

We strive for complete transparency and strict respect for every creator's intellectual property. If any original author, contributor, or copyright holder believes an attribution, license text, link, or derived summary should be updated or removed, please open an issue at [https://github.com/wookat/huixing/issues](https://github.com/wookat/huixing/issues) and we will promptly address it.

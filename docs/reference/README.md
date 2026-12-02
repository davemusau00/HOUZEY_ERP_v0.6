# Historical product and implementation references

| Included source | What to find |
| --- | --- |
| [Original Product and SaaS Blueprint](HOUZEY_ERP_Product_and_SaaS_Blueprint.md) | Proposed route inventory, component families, workflow register, systems, product gates and a documented v0.5 baseline |
| [HOUZEY ERP v0.2 Complete Handoff](HOUZEY_ERP_v0.2_Complete_Handoff.zip) | Original interactive demo, earlier runnable finance app, project audit, product experience blueprint, product documentation, requirements and acceptance registers, working forms and reference assets |
| [Research and larger API proposal](../design-reference/README.md) | Original UX research, workflows and design contract retained in the v0.6 source tree |

To explore the early demo, extract the v0.2 archive into a different writable folder, launch its included build per its own README and open `http://127.0.0.1:8788/demo`. If port 8788 is in use, stop the other runner before starting it. The v0.2 origin should have its own browser profile or port when comparing the two versions. The earlier demo stores fictional edits in the browser. Its `src/screens/`, `src/ui/`, `src/reporting.mjs` and `src/navigation.jsx` are useful design references.

Inside the v0.2 archive, start with `handoff/RELEASE_HANDBOOK.md` or the matching PDF. The `handoff/reference/HOUZEY_ERP_Documentation/` directory contains the editable product specification, acceptance and decisions CSVs, operating guides and templates. Read any dated policy or regulatory source against current requirements before operating a live property. The current repository’s [OpenAPI contract](../api/openapi.json) is the source for v0.6 endpoints. The older contracts describe their own release or a planned product.

| Source | Provenance |
| --- | --- |
| Main codebase | `HOUZEY_ERP_v0.6_Complete_Codebase.zip`, app `0.6.0`, source compared against Git checkout `8845713` |
| Main source ZIP SHA-256 | `d1765ffaa9f7d46ff44eedc5143c662063a131d8bb560860109bb495a2754bf9` |
| v0.2 ZIP SHA-256 | `2ebc20c7c00889c909d78ff79930dbe295265a835ac31686dd93ce3e7c31ad54` |
| Earlier blueprint | `HOUZEY_ERP_Product_and_SaaS_Blueprint.md`, 29 November 2026, describing the v0.5 baseline and intended scope |

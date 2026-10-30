# thsmock

Static nginx-based mock of the external trust agency (THS) consent endpoint
used by `psa.service.informationservice` during development and pre-go-live.

Any `GET /consent/<pseudonym>` request returns the documented example
`AggregatedConsentResponse` verbatim. The mock has no dynamic behaviour by
design: it doubles as the binding schema reference for the production THS
implementation.

## Endpoints

| Method | Path                   | Response                                                |
| ------ | ---------------------- | ------------------------------------------------------- |
| `GET`  | `/consent/{pseudonym}` | `responses/consent.json` (HTTP 200, `application/json`) |
| `GET`  | `/health`              | HTTP 200 `ok` (used for container readiness checks)     |

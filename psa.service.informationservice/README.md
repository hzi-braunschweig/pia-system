# informationservice

Adapter service that exposes aggregated consent data from an external trust
agency backend (initially the NAKO Treuhandstelle, mocked by
`psa.service.thsmock` during pre-go-live) to the PIA information portal.

The service is pluggable: alternative data sources are realised as separate
services that expose the same public API surface and are swapped in via
Kustomize.

## Endpoints

- `GET /informationportal/visibility` — `{ visible: boolean }`. Returns whether
  the information portal is enabled for the authenticated participant's study.
- `GET /informationportal/consents` — `InformationPortalConsentResponse`.
  Returns the aggregated consent state for the authenticated participant.

Both endpoints require a `Proband` JWT.

## Configuration

| ENV variable                | Purpose                                                                |
| --------------------------- | ---------------------------------------------------------------------- |
| `THS_BASE_URL`              | Base URL of the external trust agency backend (or thsmock during dev). |
| `THS_BEARER_TOKEN`          | Bearer token used to authenticate against the trust agency backend.    |
| `THS_TIMEOUT_MS`            | Request timeout in milliseconds. Default `5000`.                       |
| `USERSERVICE_HOST`          | Host of the internal userservice API.                                  |
| `USERSERVICE_INTERNAL_PORT` | Port of the internal userservice API.                                  |

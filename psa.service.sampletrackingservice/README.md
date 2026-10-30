# psa.service.sampletrackingservice

Sample tracking service periodically loads all hl7 and CSV labResults from sftp servers, parses them and saves them to qpia.
It also provides api endpoints for bio sample submittance and labresults

## Getting Started

### Development

See [development documentation](../docs/development.md).

### Test

- Install dependencies `pnpm install`
- Run integration tests `pnpm run test.int`
- Run unit tests `pnpm run test.unit`

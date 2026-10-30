# psa.lib.licensecollector

Collects third-party license information from pnpm dependencies and generates a license file.

## Usage

### CLI

```bash
licensecollector [options] [root]
```

**Options:**

- `-t, --target <path>` - Output file path (default: `./THIRD_PARTY_LICENSES`)
- `-f, --format <format>` - Output format: `text` or `json` (default: `text`)
- `-p, --onlyProduction` - Include only production dependencies
- `-e, --excludePackages <packages>` - Exclude packages (semicolon-separated)
- `-d, --addDocker` - Include Docker base image licenses
- `--allowNetwork` - Allow fetching license texts from network
- `--reportUnusedCompleter` - Show unused package-specific license files

**Example:**

```bash
licensecollector -d -f text -t ./THIRD_PARTY_LICENSES .
```

### Programmatic

```typescript
import { collectLicenses } from '@pia-system/licensecollector';

const licenses = await collectLicenses({
  root: './',
  onlyProduction: false,
  addDocker: true,
});
```

## Custom License Texts

Add package-specific license files to `resources/packages/`:

- Regular packages: `packagename.txt`
- Scoped packages: `@scope/packagename.txt`

Shared license templates go in `resources/shared/` (e.g., `apache-2.0.txt`).

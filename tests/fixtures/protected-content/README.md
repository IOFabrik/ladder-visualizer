# Protected content samples

These L5X files were written for tests and carry the repository's license. They
contain no exported project. `EncodedData` elements stand for source-protected
routines, and their payload is ordinary text.

| File | Content |
| --- | --- |
| `opaque-identity-values.L5X` | An AOI and a program that each hold a protected routine named `Protected` |
| `decoded-opaque-identity.L5X` | The same project, with a readable ladder routine in place of the protected AOI routine |
| `opaque-target-name-use.L5X` | A routine export whose target is the protected AOI routine, although `TargetName` names another routine |
| `opaque-target-name-type-use.L5X` | The same export with a matching `TargetName` |

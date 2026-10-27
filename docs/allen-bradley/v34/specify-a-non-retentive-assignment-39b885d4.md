# Specify a non-retentive assignment

Logix Designer v34 · language-construct

The non-retentive assignment is different from the regular assignment described above in that the tag in a non-retentive assignment is reset to zero each time the controller:


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| ST | documented | Structured Text topic in the source index |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| ST | construct | table-1 |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Specify a non-retentive assignment — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: shared or unspecified.

| Component | Description | Description |
| --- | --- | --- |
| tag | Represents the tag that is getting the new value; the tag must be a BOOL, SINT, INT, DINT, STRING, or REAL. Tip: The STRING tag is applicable to CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers only. | Represents the tag that is getting the new value; the tag must be a BOOL, SINT, INT, DINT, STRING, or REAL. Tip: The STRING tag is applicable to CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers only. |
| [:=] | Is the non-retentive assignment symbol. | Is the non-retentive assignment symbol. |
| expression | Represents the new value to assign to the tag. | Represents the new value to assign to the tag. |
| expression | If tag is this data type | Use this type of expression |
| expression | BOOL | BOOL |
| expression | SINT | Numeric |
| expression | INT | Numeric |
| expression | DINT | Numeric |
| expression | REAL | Numeric |
| expression | STRING (CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers only). | String type, including string tag and string literal CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers( only) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| tag | unknown | unknown | unknown | not stated | — | — |
| [:=] | unknown | unknown | unknown | not stated | — | — |
| expression | unknown | unknown | unknown | not stated | — | — |

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, tag): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, [:=]): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, expression): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Assign an ASCII character to a string data member](assign-an-ascii-character-to-a-string-data-member-db27386a.md)
- [Structured Text Components: Assignments](structured-text-components-assignments-6fab0e68.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `348204.htm` — SHA-256 `06978576da5a5b5143035b42e8288ee1804c001d58dbc757e11074f4e06b9e7a`
  - Instruction Set → Structured Text Attributes → Structured Text Components: Assignments → Specify a non-retentive assignment

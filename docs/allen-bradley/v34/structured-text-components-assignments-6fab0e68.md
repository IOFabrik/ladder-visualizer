# Structured Text Components: Assignments

Logix Designer v34 · language-construct

Use an assignment to change the value stored within a tag.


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

### Structured Text Components: Assignments — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: shared or unspecified.

| Component | Description | Description |
| --- | --- | --- |
| Tag | Represents the tag that is getting the new value; the tag must be a BOOL, SINT, INT, DINT, STRING, or REAL. Tip: The STRING tag is applicable to CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers only. | Represents the tag that is getting the new value; the tag must be a BOOL, SINT, INT, DINT, STRING, or REAL. Tip: The STRING tag is applicable to CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers only. |
| := | Is the assignment symbol | Is the assignment symbol |
| Expression | Represents the new value to assign to the tag | Represents the new value to assign to the tag |
| Expression | If tag is this data type | Use this type of expression |
| Expression | BOOL | BOOL |
| Expression | SINT INT DINT REAL | Numeric |
| Expression | STRING (CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers only). | String type, including string tag and string literal (CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers only). |
| ; | Ends the assignment | Ends the assignment |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Tag | unknown | unknown | unknown | not stated | — | — |
| := | unknown | unknown | unknown | not stated | — | — |
| Expression | unknown | unknown | unknown | not stated | — | — |
| ; | unknown | unknown | unknown | not stated | — | — |

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Tag): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, :=): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Expression): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, ;): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Assign an ASCII character to a string data member](assign-an-ascii-character-to-a-string-data-member-db27386a.md)
- [Specify a non-retentive assignment](specify-a-non-retentive-assignment-39b885d4.md)
- [Structured Text Components: Expressions](structured-text-components-expressions-2daaed7f.md)
- [Character string literals](character-string-literals-5cc6f0ab.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14766.htm` — SHA-256 `306ab9c5076d989cef97b71098dc00d51649dced2bb2201ecc162a3f33774617`
  - Instruction Set → Structured Text Attributes → Structured Text Components: Assignments

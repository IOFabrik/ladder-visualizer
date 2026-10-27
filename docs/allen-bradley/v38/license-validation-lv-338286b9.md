# License Validation (LV)

Logix Designer v38 · instruction

The License Validation ( LV) instruction verifies if a non-expired license associated with a routine or Add-On Instruction is present in the controller.

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; Not available |
| ST | unavailable | Structured Text; Not available |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: LV.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Vendor Code | DINT | immediate | Unique number identifying the vendor of the license associated with a routine or Add-On Instruction. Accepts an immediate integer value in the range of 0 to 2,147,483,647. |
| Product Code | DINT | immediate | Unique number identifying the product code of the license associated with a routine or Add-On Instruction. Accepts an immediate integer value in the range of 0 to 2,147,483,647. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Vendor Code | unknown | unknown | unknown | not stated | — | — |
| Product Code | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/license/License-validation--lv-.html` — SHA-256 `69cd650c55ca62959aa772cc14779b0164f0e2c53c103b32e9ba269dbe4cc0cd`
  - Instruction Set → license → License Validation (LV)

# Stop

Logix Designer v38 · language-construct

In a sequential function chart (SFC), a stop pauses the execution of the SFC.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; Not Available |
| FBD | unavailable | Function Block; Not Available |
| SFC | documented | Sequential Function Chart |
| ST | unavailable | Structured Text; Not Available |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | construct |  |  |
| FBD | unspecified |  |  |
| SFC | element | table-2 | table-3 |
| ST | construct |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Sequential Function Chart — operands (table-2)

Language: SFC; form: element; instruction: shared or unspecified.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Stop | SFC_STOP | tag | pauses the execution of the SFC. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Stop | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Description — members (table-3)

Language: shared or unspecified; form: element; instruction: shared or unspecified.

| If you want to | Then check or set this member | Data Type | Details | Details |
| --- | --- | --- | --- | --- |
| determine when the controller has reached the stop | X | BOOL |  |  |
| determine to which step an SFC Reset (SFR) instruction has set the SFC | Reset | BOOL | The Reset bit marks the step that will execute when an SFC Pause (SFP) instruction resumes the execution of the SFC. When an SFC Reset (SFR) instruction executes, it pauses the SFC chart and sets the Reset bit of a step in the SFC. To resume the execution of the SFC, execute an SFC Pause (SFP) instruction. This instruction starts the SFC at the step with the Reset bit on and then clears the Reset bit. | The Reset bit marks the step that will execute when an SFC Pause (SFP) instruction resumes the execution of the SFC. When an SFC Reset (SFR) instruction executes, it pauses the SFC chart and sets the Reset bit of a step in the SFC. To resume the execution of the SFC, execute an SFC Pause (SFP) instruction. This instruction starts the SFC at the step with the Reset bit on and then clears the Reset bit. |
| determine how many times a stop has become active | Count | DINT | This is not a count of scans of the stop. The count increments each time the stop becomes active. It increments again only after the stop goes inactive and then active again. | This is not a count of scans of the stop. The count increments each time the stop becomes active. It increments again only after the stop goes inactive and then active again. |
| use one tag for the various status bits of this action | Status | DINT | For this member | Use this bit |
| use one tag for the various status bits of this action | Status | DINT | Reset | 22 |
| use one tag for the various status bits of this action | Status | DINT | X | 31 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| X | unknown | unknown | unknown | not stated | — | — |
| Reset | unknown | unknown | unknown | not stated | — | — |
| Count | unknown | unknown | unknown | not stated | — | — |
| Status | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/sfc/stop.html` — SHA-256 `933f8608dae549f2cdd9be65d43a5051d27dd6124ccd966c628efc20b65d01a2`
  - Instruction Set → sfc → Stop

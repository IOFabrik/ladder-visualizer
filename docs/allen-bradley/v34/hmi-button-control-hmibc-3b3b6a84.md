# HMI Button Control (HMIBC)

Logix Designer v34 · instruction

Use the HMI Button Control (HMIBC) instruction with a PanelView 5500 Human Machine Interface (HMI) to enable operators to initiate machine control operations, such as jogging a motor or enabling a valve, with a high degree of accuracy and determinism.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4 | table-5, table-6 |
| FBD | unspecified | table-4 | table-5, table-6 |
| ST | instruction | table-4 | table-5, table-6 |

## Source syntax

**ST**

```text
HMIBC (HMIBC tag)
```

| HMIBC argument | Position | Matching source fields |
| --- | --- | --- |
| HMIBC tag | 1 | table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: HMIBC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| HMIBC tag | HMIBC | tag | Goes active when the data bit is set |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| HMIBC tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### HMIBC Structure — members (table-5)

Language: shared or unspecified; form: unspecified; instruction: HMIBC; structure: HMIBC.

| Input parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute. |
| Prog FB | BOOL | Program Feedback. This value is not processed by the instruction, but transmitted to all registered HMI devices. The purpose or meaning of this value is user defined. For example, use this to determine if the expected action actually executes when pressing the button and displays that status on the HMI device. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | — | — |
| Prog FB | input | read | source-label | not stated | — | — |

<a id="table-6"></a>

### HMIBC Structure — members (table-6)

Language: shared or unspecified; form: unspecified; instruction: HMIBC; structure: HMIBC.

| Output parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Button State | BOOL | Cleared to false when no registered HMI device buttons are pressed. Set to true when at least one registered HMI button is pressed. Default value is false. |
| Out | BOOL | When EnableIn is true: Cleared to false when none of the registered HMI devices buttons are pressed. Set to true when at least one registered HMI button is pressed. When EnableIn is false : Cleared to false Default value is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Button State | output | write | source-label | not stated | Default value is false. | — |
| Out | output | write | source-label | not stated | Default value is false. | — |

## Interface notes

- Shared / unspecified: These operands are located on the instruction.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `46500.htm` — SHA-256 `f4cbd3dab66ae547dc4b93bf221cdc8addb54c298b9296fc1a4a1e6744ad009a`
  - Instruction Set → Drives Instructions → HMI Button Control (HMIBC)
- `46504.htm` — SHA-256 `0157b7203e5110c2d26c1b6bf84313459e7bd4fd1662b2b20802e923a0a6f3a9`
  - Instruction Set → Drives Instructions → HMI Button Control (HMIBC)
- `46510.htm` — SHA-256 `f4cbd3dab66ae547dc4b93bf221cdc8addb54c298b9296fc1a4a1e6744ad009a`
  - Instruction Set → Drives Instructions → HMI Button Control (HMIBC)

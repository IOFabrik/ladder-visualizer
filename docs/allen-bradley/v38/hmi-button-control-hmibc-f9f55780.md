# HMI Button Control (HMIBC)

Logix Designer v38 · instruction

Use the HMI Button Control (HMIBC) instruction with a PanelView 5500 Human Machine Interface (HMI) to enable operators to initiate machine control operations, such as jogging a motor or enabling a valve, with a high degree of accuracy and determinism.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2, table-3 |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction | table-1 | table-2, table-3 |

## Source syntax

**ST**

```text
HMIBC (HMIBC tag)
```

| HMIBC argument | Position | Matching source fields |
| --- | --- | --- |
| HMIBC tag | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: HMIBC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| HMIBC tag | HMIBC | tag | Goes active when the data bit is set |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| HMIBC tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### HMIBC Structure — members (table-2)

Language: shared or unspecified; form: unspecified; instruction: HMIBC; structure: HMIBC.

| Input parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute. |
| Prog FB | BOOL | Program Feedback. This value is not processed by the instruction, but transmitted to all registered HMI devices. The purpose or meaning of this value is user defined. For example, use this to determine if the expected action actually executes when pressing the button and displays that status on the HMI device. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | — | — |
| Prog FB | input | read | source-label | not stated | — | — |

<a id="table-3"></a>

### HMIBC Structure — members (table-3)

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

- `help/clinset/hmi/hmi-button-control--hmibc-_2.html` — SHA-256 `e3360fd13cf280aa92bd46a337fe68706bf336750190188bffdce20a404817ed`
  - Instruction Set → hmi → HMI Button Control (HMIBC)
- `help/clinset/hmi/hmi-button-control--hmibc-.html` — SHA-256 `3fcd31223659ab90842fdcb31e3e939ee17967de0ee29884b5dff475fa013e87`
  - Instruction Set → hmi → HMI Button Control (HMIBC)

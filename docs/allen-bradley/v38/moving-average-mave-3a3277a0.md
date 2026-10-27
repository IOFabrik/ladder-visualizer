# Moving Average (MAVE)

Logix Designer v38 · instruction

The Moving Average (MAVE) instruction calculates a time average value for the In signal.

This information applies to the CompactLogix 5370, ControlLogix 5570, CompactGuardLogix 5370, GuardLogix 5570, CompactGuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-2, table-3, table-5, table-6 |
| ST | instruction | table-4 | table-5, table-6, table-2, table-3 |

## Source syntax

**ST**

```text
MAVE(MAVE_tag,storage,weight);
```

| MAVE argument | Position | Matching source fields |
| --- | --- | --- |
| MAVE_tag | 1 | table-1 row 1; table-4 row 1 |
| storage | 2 | table-1 row 2; table-4 row 2 |
| weight | 3 | table-1 row 3; table-4 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: MAVE.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| MAVE tag | MOVING_AVERAGE | structure | MAVE structure |
| storage | REAL | array | Holds the moving average samples. This array must be at least as large as NumberOfSamples. |
| weight | REAL | array | (optional) Used for weighted averages. This array must be at least as large as NumberOfSamples. Element [0] is used for the newest sample; element [n] is used for the oldest sample. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MAVE tag | unknown | unknown | unknown | not stated | — | — |
| storage | unknown | unknown | unknown | not stated | — | — |
| weight | unknown | unknown | unknown | no | — | — |

<a id="table-2"></a>

### MOVING_AVERAGE Structure — members (table-2)

Language: FBD; form: unspecified; instruction: MAVE; structure: MOVING_AVERAGE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| InFault | BOOL | Bad health indicator for the input. If In is read from an analog input, then InFault is normally controlled by fault status on the analog input. When set, InFault indicates the input signal has an error, the instruction sets the appropriate bit in Status, and the instruction holds Out at its current value. When InFault transitions from set to cleared, the instruction initializes the averaging algorithm and continues executing. Default is cleared. |
| Initialize | BOOL | Initialize input to the instruction. When set, the instruction holds Out = In, except when InFault is set, in which case, the instruction holds Out at its current value. When Initialize transitions from set to cleared, the instruction initializes the averaging algorithm and continues executing. Default is cleared. |
| SampleEnable | BOOL | Enable for taking a sample of In. When set, the instruction enters the value of In into the storage array and calculates a new Out value. When SampleEnable is cleared and Initialize is cleared, the instruction holds Out at its current value. Default is set. |
| NumberOfSamples | DINT | The number of samples to be used in the calculation. If this value is invalid, the instruction sets the appropriate bit in Status and holds Out at its current value. When NumberOfSamples becomes valid again, the instruction initializes the averaging algorithm and continues executing. Valid = 1 to (minimum size of StorageArray or WeightArray, if used) Default = 1 |
| UseWeights | BOOL | Averaging scheme input to the instruction. When set, the instruction uses the weighted method to calculate the Out. When cleared, the instruction uses the uniform method to calculate Out. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InFault | input | read | source-label | not stated | Default is cleared. | — |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| SampleEnable | input | read | source-label | not stated | Default is set. | — |
| NumberOfSamples | input | read | source-label | not stated | Default = 1 | Valid = 1 to (minimum size of StorageArray or WeightArray, if used) Default = 1 |
| UseWeights | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-3"></a>

### MOVING_AVERAGE Structure — members (table-3)

Language: FBD; form: unspecified; instruction: MAVE; structure: MOVING_AVERAGE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| InFaulted (Status.1) | BOOL | In health is bad (InFault is set). |
| NumberOfSampInv (Status.2) | BOOL | NumberOfSamples invalid or not compatible with array size. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| InFaulted (Status.1) | output | write | source-label | not stated | — | — |
| NumberOfSampInv (Status.2) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: MAVE.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| MAVE tag | MOVING_AVERAGE | structure | MAVE structure |
| storage | REAL | array | Holds the moving average samples. This array must be at least as large as NumberOfSamples. |
| weight | REAL | array | (optional) Used for weighted averages. This array must be at least as large as NumberOfSamples. Element [0] is used for the newest sample; element [n] is used for the oldest sample. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MAVE tag | unknown | unknown | unknown | not stated | — | — |
| storage | unknown | unknown | unknown | not stated | — | — |
| weight | unknown | unknown | unknown | no | — | — |

<a id="table-5"></a>

### MOVING_AVERAGE Structure — members (table-5)

Language: ST; form: instruction; instruction: MAVE; structure: MOVING_AVERAGE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| InFault | BOOL | Bad health indicator for the input. If In is read from an analog input, then InFault is normally controlled by fault status on the analog input. When set, InFault indicates the input signal has an error, the instruction sets the appropriate bit in Status, and the instruction holds Out at its current value. When InFault transitions from set to cleared, the instruction initializes the averaging algorithm and continues executing. Default is cleared. |
| Initialize | BOOL | Initialize input to the instruction. When set, the instruction holds Out = In, except when InFault is set, in which case, the instruction holds Out at its current value. When Initialize transitions from set to cleared, the instruction initializes the averaging algorithm and continues executing. Default is cleared. |
| SampleEnable | BOOL | Enable for taking a sample of In. When set, the instruction enters the value of In into the storage array and calculates a new Out value. When SampleEnable is cleared and Initialize is cleared, the instruction holds Out at its current value. Default is set. |
| NumberOfSamples | DINT | The number of samples to be used in the calculation. If this value is invalid, the instruction sets the appropriate bit in Status and holds Out at its current value. When NumberOfSamples becomes valid again, the instruction initializes the averaging algorithm and continues executing. Valid = 1 to (minimum size of StorageArray or WeightArray, if used) Default = 1 |
| UseWeights | BOOL | Averaging scheme input to the instruction. When set, the instruction uses the weighted method to calculate the Out. When cleared, the instruction uses the uniform method to calculate Out. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InFault | input | read | source-label | not stated | Default is cleared. | — |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| SampleEnable | input | read | source-label | not stated | Default is set. | — |
| NumberOfSamples | input | read | source-label | not stated | Default = 1 | Valid = 1 to (minimum size of StorageArray or WeightArray, if used) Default = 1 |
| UseWeights | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-6"></a>

### MOVING_AVERAGE Structure — members (table-6)

Language: ST; form: instruction; instruction: MAVE; structure: MOVING_AVERAGE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| InFaulted (Status.1) | BOOL | In health is bad (InFault is set). |
| NumberOfSampInv (Status.2) | BOOL | NumberOfSamples invalid or not compatible with array size. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| InFaulted (Status.1) | output | write | source-label | not stated | — | — |
| NumberOfSampInv (Status.2) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/procdrivesstat/mave_2.html` — SHA-256 `1b562c42d300d244eef78ed926e50276eda12fd419dc2ff80df2c4a144539bc6`
  - Instruction Set → procdrivesstat → Moving Average (MAVE)
- `help/clinset/procdrivesstat/mave.html` — SHA-256 `7608d64dbdf377656d5feeaa0b4c6837723d72a4ace12f27a532db8fd5bedcf0`
  - Instruction Set → procdrivesstat → Moving Average (MAVE)

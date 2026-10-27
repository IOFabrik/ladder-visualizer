# Moving Standard Deviation (MSTD)

Logix Designer v38 · instruction

The Moving Standard Deviation (MSTD) instruction calculates a moving standard deviation and average for the In signal.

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
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction | table-4 | table-2, table-3 |

## Source syntax

**ST**

```text
MSTD(MSTD_tag, StorageArray);
```

| MSTD argument | Position | Matching source fields |
| --- | --- | --- |
| MSTD_tag | 1 | No documented matching type/role |
| StorageArray | 2 | table-1 row 2; table-4 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: MSTD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| block tag | MOVING_STD_DEV | structure | MSTD structure |
| StorageArray | REAL | array | Holds the In samples. This array must be at least as large as NumberOfSamples. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| block tag | unknown | unknown | unknown | not stated | — | — |
| StorageArray | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### MOVING_STD_DEV Structure — members (table-2)

Language: FBD; form: unspecified; instruction: MSTD; structure: MOVING_STD_DEV.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| InFault | BOOL | Bad health indicator for the input. If In is read from an analog input, then InFault is normally controlled by fault status on the analog input. When set, InFault indicates the input signal has an error, the instruction sets the appropriate bit in Status, and the instruction holds Out and Average at their current values. When InFault transitions from set to cleared, the instruction initializes the averaging algorithm and continues executing. Default is cleared. |
| Initialize | BOOL | Initialize input to the instruction. When set, the instruction sets Out = 0.0 and Average = In, except when InFault is set, in which case, the instruction holds both Out and Average at their current values. When Initialize transitions from set to cleared, the instruction initializes the standard deviation algorithm and continues executing. Default is cleared. |
| SampleEnable | BOOL | Enable for taking a sample of In. When set, the instruction enters the value of In into the storage array and calculates a new Out and Average value. When SampleEnable is cleared and Initialize is cleared, the instruction holds Out and Average at their current values. Default is cleared. |
| NumberOfSamples | DINT | The number of samples to be used in the calculation. If this value is invalid, the instruction sets the appropriate bit in Status and the instruction holds Out and Average at their current values. When NumberOfSamples becomes valid again, the instruction initializes the standard deviation algorithm and continues executing. Valid = 1 to size of the storage array Default = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InFault | input | read | source-label | not stated | Default is cleared. | — |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| SampleEnable | input | read | source-label | not stated | Default is cleared. | — |
| NumberOfSamples | input | read | source-label | not stated | Default = 1 | Valid = 1 to size of the storage array Default = 1 |

<a id="table-3"></a>

### MOVING_STD_DEV Structure — members (table-3)

Language: FBD; form: unspecified; instruction: MSTD; structure: MOVING_STD_DEV.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows |
| Out | REAL | The calculated output of the algorithm. |
| Average | REAL | The calculated average of the algorithm. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| InFaulted (Status.1) | BOOL | In health is bad. InFault is set. |
| NumberOfSampInv (Status.2) | BOOL | NumberOfSamples invalid or not compatible with array size. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Average | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| InFaulted (Status.1) | output | write | source-label | not stated | — | — |
| NumberOfSampInv (Status.2) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: MSTD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| block tag | MOVING_STD_DEV | structure | MSTD structure |
| StorageArray | REAL | array | Holds the In samples. This array must be at least as large as NumberOfSamples. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| block tag | unknown | unknown | unknown | not stated | — | — |
| StorageArray | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/procdrivesstat/mstd_2.html` — SHA-256 `c71ac4a1fd5fe367d53169f799c3015697ff9e41966e9f35da6ace90d56a6b8d`
  - Instruction Set → procdrivesstat → Moving Standard Deviation (MSTD)
- `help/clinset/procdrivesstat/mstd.html` — SHA-256 `e8fe73e715dc76b1bfdf1dacb7d48e3144478d1ae4d67329a1ca13535cbdca1c`
  - Instruction Set → procdrivesstat → Moving Standard Deviation (MSTD)

# Deadtime (DEDT)

Logix Designer v34 · instruction

The DEDT instruction performs a delay of a single input.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-2 | table-3, table-4 |
| ST | instruction | table-1 | table-3, table-4 |

## Source syntax

**ST**

```text
DEDT(DEDT_tag,storage);
```

| DEDT argument | Position | Matching source fields |
| --- | --- | --- |
| DEDT_tag | 1 | table-1 row 1; table-2 row 1 |
| storage | 2 | table-1 row 2; table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: DEDT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DEDT tag | DEADTIME | structure | DEDT structure |
| storage | REAL | array | deadtime buffer |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DEDT tag | unknown | unknown | unknown | not stated | — | — |
| storage | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: DEDT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DEDT tag | DEADTIME | structure | DEDT structure |
| storage | REAL | array | deadtime buffer |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DEDT tag | unknown | unknown | unknown | not stated | — | — |
| storage | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### DEADTIME Structure — members (table-3)

Language: FBD; form: unspecified; instruction: DEDT; structure: DEADTIME.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| InFault | BOOL | Bad health indicator for the input. If the input value is read from an analog input, then InFault is controlled by fault status on the analog input. If true, InFault indicates the input signal has an error, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Out is held. Default is false. false = good health |
| Deadtime | REAL | Deadtime input to the instruction. Enter the deadtime in seconds. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = 0.0 to (StorageArray size * DeltaT) Default = 0.0 |
| Gain | REAL | Gain input to the instruction. The value of In is multiplied by this value. This allows simulation of a process gain. Valid = any float Default = 1.0 |
| Bias | REAL | Bias input to the instruction. The value of In multiplied by the Gain is added to this value. This allows simulation of an ambient condition. Valid = any float Default = 0.0 |
| TimingMode | DINT | Selects timing execution mode. 0 = Period mode 1 = oversample mode 2 = real time sampling mode Valid = 0 to 2 Default = 0 For more information about timing modes, see Function Block Attributes. |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InFault | input | read | source-label | not stated | Default is false. | — |
| Deadtime | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to (StorageArray size * DeltaT) Default = 0.0 |
| Gain | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Bias | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| TimingMode | input | read | source-label | not stated | Default = 0 For more information about timing modes, see Function Block Attributes. | Valid = 0 to 2 Default = 0 For more information about timing modes, see Function Block Attributes. |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-4"></a>

### DEADTIME Structure — members (table-4)

Language: FBD; form: unspecified; instruction: DEDT; structure: DEADTIME.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the deadtime algorithm. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| InFaulted (Status.1) | BOOL | In health is bad. |
| DeadtimeInv (Status.2) | BOOL | Invalid Deadtime value. |
| TimingMode (Status.27) | BOOL | Invalid TimingMode value. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set when ABS(DeltaT - RTSTime) &gt; 1 millisecond. |
| RTSTimeInv (Status.29) | BOOL | Invalid RTSTime value. |
| RTSTimeStampInv (Status.30) | BOOL | Invalid RTSTimeStamp value. |
| DeltaTInv (Status.31) | BOOL | Invalid DeltaT value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| DeltaT | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| InFaulted (Status.1) | output | write | source-label | not stated | — | — |
| DeadtimeInv (Status.2) | output | write | source-label | not stated | — | — |
| TimingMode (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14802.htm` — SHA-256 `8f68adea164dd1b922ebc1949de67df6c11ee65aaf353ef058d369513218be0d`
  - Instruction Set → Process Control Instructions → Deadtime (DEDT)
- `19261.htm` — SHA-256 `0101f98e077890e50552d72d31f86ff6fb183c5e3aa80bba11b2841aa0b58302`
  - Instruction Set → Process Control Instructions → Deadtime (DEDT)

# Derivative (DERV)

Logix Designer v38 · instruction

The DERV instruction calculates the amount of change of a signal over time in per-second units.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available for ladder diagram. |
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
DERV(DERV_tag);
```

| DERV argument | Position | Matching source fields |
| --- | --- | --- |
| DERV_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: DERV.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DERV tag | DERIVATIVE | structure | DERV structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DERV tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### DERIVATIVE Structure — members (table-2)

Language: FBD; form: unspecified; instruction: DERV; structure: DERIVATIVE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Gain | REAL | Derivative multiplier Valid = any float Default = 1.0 |
| ByPass | BOOL | Request to bypass the algorithm. When ByPass is true, the instruction sets Out = In. Default is false. |
| TimingMode | DINT | Selects timing execution mode. 0 = periodic mode 1 = oversampling mode 2 = Real time sampling mode For more information about timing modes, see Function Block Attributes Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| ByPass | input | read | source-label | not stated | Default is false. | — |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-3"></a>

### DERIVATIVE Structure — members (table-3)

Language: FBD; form: unspecified; instruction: DERV; structure: DERIVATIVE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| TimingModeInv (Status.27) | BOOL | Invalid TimingMode value. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set to true when ABS (DeltaT - RTSTime) &gt; 1 millisecond. |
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
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: DERV.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DERV tag | DERIVATIVE | structure | DERV structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DERV tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_filter/Derivative--derv-_2.html` — SHA-256 `aca96c6538e45af1f0421487d57c9a98a63338eb57b5a23ba6ff5ac92454362f`
  - Instruction Set → processdrives_filter → Derivative (DERV)
- `help/clinset/processdrives_filter/Derivative--derv-_3.html` — SHA-256 `0c19fd5f56460c3975a50ad518f79bc934b233719f06aa58412810393921ea41`
  - Instruction Set → processdrives_filter → Derivative (DERV)
- `help/clinset/processdrives_filter/Derivative--derv-.html` — SHA-256 `3faf26b47db63c0aa5325bd45921ada6b4da2abb3136e6b5b29655ca337f13ab`
  - Instruction Set → processdrives_filter → Derivative (DERV)

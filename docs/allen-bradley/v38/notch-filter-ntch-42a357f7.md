# Notch Filter (NTCH)

Logix Designer v38 · instruction

See Structured Text Syntax for more information on the syntax of expressions within structured text.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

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
NTCH(NTCH_tag);
```

| NTCH argument | Position | Matching source fields |
| --- | --- | --- |
| NTCH_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: NTCH.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| NTCH tag | FILTER_NOTCH | Structure | NTCH structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| NTCH tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### FILTER_NOTCH Structure — members (table-2)

Language: FBD; form: unspecified; instruction: NTCH; structure: FILTER_NOTCH.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | Request to initialize filter control algorithm. When true, the instruction sets Out = In. Default is false. |
| WNotch | REAL | The filter center frequency in radians/second. If WNotch &lt; minimum or WNotch &gt; maximum, the instruction sets the appropriate bit in status and limits WNotch. Valid = see Description section below for valid ranges Default = maximum positive float |
| QFactor | REAL | Controls the width and depth ratio. Set QFactor = 1 / (2*desired damping factor). If QFactor &lt; minimum or QFactor &gt; maximum value, the instruction sets the appropriate bit in Status and limits QFactor. Valid = 0.5 to 100.0 Default = 0.5 |
| Order | REAL | Order of the filter. Order controls the sharpness of the cutoff. If Order is invalid, the instruction sets the appropriate bit in Status and uses Order = 2. Valid = 2 or 4 Default = 2 |
| TimingMode | DINT | Selects timing execution mode. 0 = Periodic mode 1 = Oversample mode 2 = Real time sampling mode2 For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default is false. | — |
| WNotch | input | read | source-label | not stated | Default = maximum positive float | Valid = see Description section below for valid ranges Default = maximum positive float |
| QFactor | input | read | source-label | not stated | Default = 0.5 | Valid = 0.5 to 100.0 Default = 0.5 |
| Order | input | read | source-label | not stated | Default = 2 | Valid = 2 or 4 Default = 2 |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-3"></a>

### FILTER_NOTCH Structure — members (table-3)

Language: FBD; form: unspecified; instruction: NTCH; structure: FILTER_NOTCH.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| WNotchInv (Status.1) | BOOL | WNotch &lt; minimum or WNotch &gt; maximum |
| QFactorInv (Status.2) | BOOL | QFactor &lt; minimum or QFactor &gt; maximum |
| OrderInv (Status.3) | BOOL | Invalid Order value. |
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
| WNotchInv (Status.1) | output | write | source-label | not stated | — | — |
| QFactorInv (Status.2) | output | write | source-label | not stated | — | — |
| OrderInv (Status.3) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: NTCH.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| NTCH tag | FILTER_NOTCH | structure | NTCH structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| NTCH tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_filter/Notch-filter--ntch-_2.html` — SHA-256 `eab327a19ee798cf5240b6232d2bb028eb001b25172a3e17e437494de39d328b`
  - Instruction Set → processdrives_filter → Notch Filter (NTCH)
- `help/clinset/processdrives_filter/Notch-filter--ntch-_3.html` — SHA-256 `d174fec5cd3655b7bcd3a3bec2e0647fb05877030cf9619060ebdbe79f47d953`
  - Instruction Set → processdrives_filter → Notch Filter (NTCH)
- `help/clinset/processdrives_filter/Notch-filter--ntch-.html` — SHA-256 `42b16efc4bc820c614ea6a18ffc8aa67f7aa8d7de75f26af9df63fb333e11a08`
  - Instruction Set → processdrives_filter → Notch Filter (NTCH)

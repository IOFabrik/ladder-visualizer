# Low Pass Filter (LPF)

Logix Designer v38 · instruction

The LPF instruction provides a filter to attenuate input frequencies that are above the cutoff frequency.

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
LPF(LPF_tag);
```

| LPF argument | Position | Matching source fields |
| --- | --- | --- |
| LPF_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: LPF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| LPF tag | FILTER_LOW_PASS | Structure | LPF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LPF tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### FILTER_LOW_PASS Structure — members (table-2)

Language: FBD; form: unspecified; instruction: LPF; structure: FILTER_LOW_PASS.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | Request to initialize filter control algorithm. When true, the instruction sets Out = In. Default is false. |
| WLag | REAL | The lag frequency in radians/second. If WLag &lt; minimum or WLag &gt; maximum, the instruction sets the appropriate bit in Status and limits WLag. Valid = see Description section below for valid ranges Default = 0.0 |
| Order | REAL | Order of the filter. Order controls the sharpness of the cutoff. If Order is invalid, the instruction sets the appropriate bit in Status and uses Order = 1. Valid = 1 to 3 Default = 1 |
| TimingMode | DINT | Selects timing execution mode. 0 = Period mode 1 = Oversample mode 2 = Real-time sampling mode For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default is false. | — |
| WLag | input | read | source-label | not stated | Default = 0.0 | Valid = see Description section below for valid ranges Default = 0.0 |
| Order | input | read | source-label | not stated | Default = 1 | Valid = 1 to 3 Default = 1 |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-3"></a>

### FILTER_LOW_PASS Structure — members (table-3)

Language: FBD; form: unspecified; instruction: LPF; structure: FILTER_LOW_PASS.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| WLagInv (Status.1) | BOOL | WLag &lt; minimum value or WLag &gt; maximum value. |
| OrderInv (Status.2) | BOOL | Invalid Order value. |
| TimingModeInv (Status.27) | BOOL | Invalid TimingMode value. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set to true when ABS(DeltaT – RTSTime) &gt; 1 millisecond. |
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
| WLagInv (Status.1) | output | write | source-label | not stated | — | — |
| OrderInv (Status.2) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: LPF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| LPF tag | FILTER_LOW_PASS | structure | LPF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LPF tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_filter/Low-pass-filter--lpf-_2.html` — SHA-256 `23bcadc4463012c91e4ef0d755537b954be58eebf0625d248ddd6bce927dee93`
  - Instruction Set → processdrives_filter → Low Pass Filter (LPF)
- `help/clinset/processdrives_filter/Low-pass-filter--lpf-_3.html` — SHA-256 `694ecacebc700b91265ab8bf24533ef608f0b21273571722dfdef057ad0fb2bf`
  - Instruction Set → processdrives_filter → Low Pass Filter (LPF)
- `help/clinset/processdrives_filter/Low-pass-filter--lpf-.html` — SHA-256 `235a4a46bb6c1eeadb7a14afdbc38ea1d47165a2d43bb4360b0281681b6f378e`
  - Instruction Set → processdrives_filter → Low Pass Filter (LPF)

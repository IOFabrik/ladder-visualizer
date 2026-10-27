# High Pass Filter (HPF)

Logix Designer v38 · instruction

The HPF instruction provides a filter to attenuate input frequencies that are below the cutoff frequency.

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
| ST | instruction | table-4 |  |

## Source syntax

**ST**

```text
HPF(HPF_tag);
```

| HPF argument | Position | Matching source fields |
| --- | --- | --- |
| HPF_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: HPF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| HPF tag | FILTER_HIGH_PASS | structure | HPF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| HPF tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — members (table-2)

Language: FBD; form: unspecified; instruction: HPF.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | Request to initialize filter control algorithm. When true, the instruction sets Out = In. Default is false. |
| WLead | REAL | The lead frequency in radians/second. If WLead &lt; minimum or WLead &gt; maximum, the instruction sets the appropriate bit in Status and limits WLead. Valid = see Description section below for valid ranges. Default = 0.0 |
| Order | REAL | Order of the filter. Order controls the sharpness of the cutoff. If Order is invalid, the instruction sets the appropriate bit in Status and uses Order = 1. Valid = 1 to 3 Default = 1 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default is false. | — |
| WLead | input | read | source-label | not stated | Default = 0.0 | Valid = see Description section below for valid ranges. |
| Order | input | read | source-label | not stated | Default = 1 | Valid = 1 to 3 Default = 1 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-3"></a>

### Function Block — members (table-3)

Language: FBD; form: unspecified; instruction: HPF.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| WLeadInv (Status.1) | BOOL | WLead &lt; minimum value or WLead &gt; maximum value. |
| OrderInv (Status.2) | BOOL | Invalid Order value. |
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
| WLeadInv (Status.1) | output | write | source-label | not stated | — | — |
| OrderInv (Status.2) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: HPF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| HPF tag | FILTER_HIGH_PASS | Structure | HPF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| HPF tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_filter/high-pass-filter--hpf-_2.html` — SHA-256 `71a5b82b199f033e072f287386d70400bd0711566aec901df5f33b54cfc63b92`
  - Instruction Set → processdrives_filter → High Pass Filter (HPF)
- `help/clinset/processdrives_filter/high-pass-filter--hpf-_3.html` — SHA-256 `36a0fc17b9bbd279a4aae11de21ce64a37f1d00ce8f1954996d563eaf0b98831`
  - Instruction Set → processdrives_filter → High Pass Filter (HPF)
- `help/clinset/processdrives_filter/high-pass-filter--hpf-.html` — SHA-256 `ae642bccbd92bb8a0fab224851a3d62543dd27455ccb90459757bb016aede971`
  - Instruction Set → processdrives_filter → High Pass Filter (HPF)

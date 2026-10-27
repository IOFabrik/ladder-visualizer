# Lead-Lag (LDLG)

Logix Designer v34 · instruction

The LDLG instruction provides a phase lead-lag compensation for an input signal.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-3, table-4 |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
LDLG(LDLG_tag);
```

| LDLG argument | Position | Matching source fields |
| --- | --- | --- |
| LDLG_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: LDLG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| LDLG tag | LEAD_LAG | Structure | LDLG structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LDLG tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: LDLG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| LDLG tag | LEAD_LAG | Structure | LDLG structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LDLG tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### LEAD_LAG Structure — members (table-3)

Language: ST; form: instruction; instruction: LDLG; structure: LEAD_LAG.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | Request to initialize filter control algorithm. When Initialize is set, Out = (In x Gain) + Bias. Default = cleared |
| Lead | REAL | The lead time in seconds. Set Lead = 0.0 to disable the lead control algorithm. If Lead &lt; 0.0, the instruction sets the appropriate bit in Status and limits Lead to 0.0. If Lead &gt; maximum positive float, the instruction sets the appropriate bit in Status. Valid = any float 0.0 Default = 0.0 |
| Lag | REAL | The lag time in seconds. The minimum lag time is DeltaT/2. If Lag &lt; DeltaT/2, the instruction sets the appropriate bit in Status and limits Lag to DeltaT/2. If Lag &gt; maximum positive float, the instruction sets the appropriate bit in Status. Valid = any float DeltaT/2 Default = 0.0 |
| Gain | REAL | The process gain multiplier. This value allows the simulation of a process gain. The In signal is multiplied by this value. I = (In x Gain) + Bias Valid = any float Default = 1.0 |
| Bias | REAL | The process offset level. This value allows the simulation of an ambient condition. This value is summed with the results of the multiplication of In times Gain. I = (In x Gain) + Bias Valid = any float Default = 0.0 |
| TimingMode | DINT | Selects timing execution mode. 0 = Periodic rate 1 = Oversample mode 2 = Real-time sampling mode Valid = 0 to 2 Default = 0 For more information about timing modes, see Function Block Attributes. |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default = cleared | — |
| Lead | input | read | source-label | not stated | Default = 0.0 | Valid = any float 0.0 Default = 0.0 |
| Lag | input | read | source-label | not stated | Default = 0.0 | Valid = any float DeltaT/2 Default = 0.0 |
| Gain | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Bias | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| TimingMode | input | read | source-label | not stated | Default = 0 For more information about timing modes, see Function Block Attributes. | Valid = 0 to 2 Default = 0 For more information about timing modes, see Function Block Attributes. |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-4"></a>

### LEAD_LAG Structure — members (table-4)

Language: ST; form: instruction; instruction: LDLG; structure: LEAD_LAG.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. |
| Out | REAL | The calculated output of the algorithm. Math status flags are used for this output. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| LeadInv (Status.1) | BOOL | Lead &lt; minimum value or Lead &gt; maximum value. |
| LagInv (Status.2) | BOOL | Lag &lt; minimum value or Lag &gt; maximum value. |
| TimingModeInv (Status.27) | BOOL | Invalid TimingMode value. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set when ABS \| DeltaT - RTSTime \| &gt; 1 (.001 second). |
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
| LeadInv (Status.1) | output | write | source-label | not stated | — | — |
| LagInv (Status.2) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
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

- `14813.htm` — SHA-256 `643e8fb1317ebf83a39d4fb71762df5e03c0e9a33d77de2792e10b36ec324d20`
  - Instruction Set → Process Control Instructions → Lead-Lag (LDLG)
- `19381.htm` — SHA-256 `7d3f49e557595fa0febdbe79945b7d26331b6f441624b2986e8c9bd11bf3b494`
  - Instruction Set → Process Control Instructions → Lead-Lag (LDLG)

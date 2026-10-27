# Second-Order Lead Lag (LDL2)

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
LDL2(LDL2_tag);
```

| LDL2 argument | Position | Matching source fields |
| --- | --- | --- |
| LDL2_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: LDL2.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| LDL2 tag | LEAD_LAG_SEC_ORDER | Structure | LDL2 structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LDL2 tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### LEAD_LAG_SEC_ORDER Structure — members (table-2)

Language: FBD; form: unspecified; instruction: LDL2; structure: LEAD_LAG_SEC_ORDER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | Request to initialize filter control algorithm. When true, the instruction sets Out = In. Default is cleared. |
| WLead | REAL | The lead corner frequency in radians/second. If WLead &lt; minimum or WLead &gt; maximum, the instruction sets the appropriate bit to true in Status and limits WLead. If the WLag:WLead ratio &gt; maximum ratio, the instruction sets the appropriate bit in Status to true and limits WLag Valid = see Description section below for valid ranges. Default = 0.0 |
| WLag | REAL | The lag corner frequency in radians/second. If WLag &lt; minimum or WLag &gt; maximum, the instruction sets the appropriate bit to true in Status and limits WLag. If the WLag:WLead ratio &gt; maximum ratio, the instruction sets the appropriate bit to true in Status and limits WLag. Valid = see Description section below for valid ranges Default = 0.0 |
| ZetaLead | REAL | Second order lead damping factor. Only used when Order = 2. If ZetaLead &lt; minimum or ZetaLead &gt; maximum, the instruction sets the appropriate bit to true in Status and limits ZetaLead. Valid = 0.0 to 4.0 Default = 0.0 |
| ZetaLag | REAL | Second order lag-damping factor. Only used when Order = 2. If ZetaLag &lt; minimum or ZetaLag &gt; maximum, the instruction sets the appropriate bit to true in Status and limits ZetaLag. Valid = 0.05 to 4.0 Default = 0.05 |
| Order | REAL | Order of the filter. Selects the first or second order filter algorithm. If invalid, the instruction sets the appropriate bit to true in Status and uses Order = 2. Valid = 1 to 2 Default = 2 |
| TimingMode | DINT | Selects timing execution mode. 0 = Periodic mode 1 = Oversample mode 2 = Real time sampling mode Valid = 0 to 2 Default = 0 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| WLead | input | read | source-label | not stated | Default = 0.0 | Valid = see Description section below for valid ranges. |
| WLag | input | read | source-label | not stated | Default = 0.0 | Valid = see Description section below for valid ranges Default = 0.0 |
| ZetaLead | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to 4.0 Default = 0.0 |
| ZetaLag | input | read | source-label | not stated | Default = 0.05 | Valid = 0.05 to 4.0 Default = 0.05 |
| Order | input | read | source-label | not stated | Default = 2 | Valid = 1 to 2 Default = 2 |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-3"></a>

### LEAD_LAG_SEC_ORDER Structure — members (table-3)

Language: FBD; form: unspecified; instruction: LDL2; structure: LEAD_LAG_SEC_ORDER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| WLeadInv (Status.1) | BOOL | WLead &lt; minimum value or WLead &gt; maximum value. |
| WLagInv (Status.2) | BOOL | WLag &lt; minimum value or WLag &gt; maximum value. |
| ZetaLeadInv (Status.3) | BOOL | Lead damping factor &lt; minimum value or lead damping factor &gt; maximum value. |
| ZetaLagInv (Status.4) | BOOL | Lag damping factor &lt; minimum value or lag damping factor &gt; maximum value. |
| OrderInv (Status.5) | BOOL | Invalid Order value. |
| WLagRatioInv (Status.6) | BOOL | WLag:WLead ratio greater than maximum value. |
| TimingModeInv (Status.27) | BOOL | Invalid TimingMode value. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set when ABS (DeltaT - RTSTime) &gt; 1 millisecond. |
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
| WLagInv (Status.2) | output | write | source-label | not stated | — | — |
| ZetaLeadInv (Status.3) | output | write | source-label | not stated | — | — |
| ZetaLagInv (Status.4) | output | write | source-label | not stated | — | — |
| OrderInv (Status.5) | output | write | source-label | not stated | — | — |
| WLagRatioInv (Status.6) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: LDL2.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| LDL2 tag | LEAD_LAG_SEC_ORDER | structure | LDL2 structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LDL2 tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_filter/Second-order-lead-lag--ldl2-_2.html` — SHA-256 `57585591ed22f26956006a40948db79d45af03fc8156a9f3c851a4464bab2505`
  - Instruction Set → processdrives_filter → Second-Order Lead Lag (LDL2)
- `help/clinset/processdrives_filter/Second-order-lead-lag--ldl2-_3.html` — SHA-256 `d4ea7d79569213e872d3f72bcf3d0c829e89bb4a300faf33d128444b0afaa65b`
  - Instruction Set → processdrives_filter → Second-Order Lead Lag (LDL2)
- `help/clinset/processdrives_filter/Second-order-lead-lag--ldl2-.html` — SHA-256 `3017fa3ab6d5420a03a122693d51de2cc24648229f82e5a7dc90fdbd3430f533`
  - Instruction Set → processdrives_filter → Second-Order Lead Lag (LDL2)

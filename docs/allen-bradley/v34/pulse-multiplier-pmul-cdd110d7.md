# Pulse Multiplier (PMUL)

Logix Designer v34 · instruction

The PMUL instruction provides an interface from a position input module, such as a resolver or encoder feedback module, to the digital system by computing the change in input from one scan to the next.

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
PMUL(PMUL_tag);
```

| PMUL argument | Position | Matching source fields |
| --- | --- | --- |
| PMUL_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: PMUL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PMUL tag | PULSE_MULTIPLIER | Structure | PMUL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PMUL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: PMUL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PMUL tag | PULSE_MULTIPLIER | Structure | PMUL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PMUL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### PULSE_MULTIPLIER Structure — members (table-3)

Language: ST; form: instruction; instruction: PMUL; structure: PULSE_MULTIPLIER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | DINT | The analog input signal to the instruction. Valid = any DINT Default = 0 |
| Initialize | BOOL | The initialize input. When set, Out is held at 0.0 and all the internal registers are set to 0. On a set to cleared transition of initialize, Inn-1 = InitialValue (not valid for Absolute mode). When cleared, the instruction executes normally. |
| InitialValue | DINT | The initial value input. On a set to cleared transition of initialize, Inn-1 = InitialValue Valid= any DINT Default = 0. |
| Mode | BOOL | The mode input. Set to enable Relative mode. Clear to enable Absolute mode. Default is set. |
| WordSize | DINT | The word size in bits. Specify the number of bits to use when computing (Inn-Inn-1) in Relative mode. WordSize is not used in Absolute mode. When the change in In is greater than 1/2 * 2(Wordsize-1), Out changes sign. When WordSize is invalid,Out is held and the instruction sets the appropriate bit in Status. Valid = 2 to 32 Default = 14 |
| Multiplier | DINT | The multiplier. Divide this value by 100,000 to control the ratio of In to Out. If invalid, the instruction limits the value and sets the appropriate bit in Status. Valid = -1,000,000 to 1,000,000 Default = 100,000 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0 | Valid = any DINT Default = 0 |
| Initialize | input | read | source-label | not stated | — | — |
| InitialValue | input | read | source-label | not stated | Default = 0. | Valid= any DINT Default = 0. |
| Mode | input | read | source-label | not stated | Default is set. | — |
| WordSize | input | read | source-label | not stated | Default = 14 | Valid = 2 to 32 Default = 14 |
| Multiplier | input | read | source-label | not stated | Default = 100,000 | Valid = -1,000,000 to 1,000,000 Default = 100,000 |

<a id="table-4"></a>

### PULSE_MULTIPLIER Structure — members (table-4)

Language: ST; form: instruction; instruction: PMUL; structure: PULSE_MULTIPLIER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. |
| Out | REAL | The instruction’s Out. If the Out calculation overflows, Out is forced to +/- and the appropriate bit in Status is set. Math status flags are set for this output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| WordSizeInv (Status.1) | BOOL | Invalid WordSize value. |
| OutOverflow (Status.2) | BOOL | The internal output calculation overflowed. |
| LostPrecision (Status.3) | BOOL | Out &lt; -224 or Out &gt; 224. When the instruction converts Out from an integer to a real value, data is lost if the result is greater than \|224\| because the REAL data type is limited to 224. |
| MultiplierInv (Status.4) | BOOL | Invalid Multiplier value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| WordSizeInv (Status.1) | output | write | source-label | not stated | — | — |
| OutOverflow (Status.2) | output | write | source-label | not stated | — | — |
| LostPrecision (Status.3) | output | write | source-label | not stated | — | — |
| MultiplierInv (Status.4) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14772.htm` — SHA-256 `9675a62df2d3a40a1fad2811c2ab54c9af3975a3c1cec143da5df7a323cf2543`
  - Instruction Set → Drives Instructions → Pulse Multiplier (PMUL)
- `19489.htm` — SHA-256 `f4ee299b52870978e3043923633e0e18b184fc7256197428e2cd04271b671e00`
  - Instruction Set → Drives Instructions → Pulse Multiplier (PMUL)

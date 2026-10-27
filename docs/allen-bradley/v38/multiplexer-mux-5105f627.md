# Multiplexer (MUX)

Logix Designer v38 · instruction

The Multiplexer (MUX) instruction selects one of eight inputs based on the selector input.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block |
| ST | unavailable | Structured Text; This instruction is not available in ladder diagram. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: MUX.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Block tag | MULTIPLEXER | Structure | MUX structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Block tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### MUX Structure — members (table-2)

Language: FBD; form: unspecified; instruction: MUX; structure: MUX.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In1 | REAL | The first analog signal input to the instruction. Valid = any float Default = 0.0 |
| In2 | REAL | The second analog signal input to the instruction. Valid = any float Default = 0.0 |
| In3 | REAL | The third analog signal input to the instruction. Valid = any float Default = 0.0 |
| In4 | REAL | The fourth analog signal input to the instruction. Valid = any float Default = 0.0 |
| In5 | REAL | The fifth analog signal input to the instruction. Valid = any float Default = 0.0 |
| In6 | REAL | The sixth analog signal input to the instruction. Valid = any float Default = 0.0 |
| In7 | REAL | The seventh analog signal input to the instruction. Valid = any float Default = 0.0 |
| In8 | REAL | The eighth analog signal input to the instruction. Valid = any float Default = 0.0 |
| Selector | DINT | The selector input to the instruction. This input determines which of the inputs (1-8) is moved into Out. If this value is invalid (which includes 0), the instruction sets the appropriate bit in Status and holds Out at its current value. Valid = 1 to 8 Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In1 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In2 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In3 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In4 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In5 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In6 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In7 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In8 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Selector | input | read | source-label | not stated | Default = 0 | Valid = 1 to 8 Default = 0 |

<a id="table-3"></a>

### MUX Structure — members (table-3)

Language: FBD; form: unspecified; instruction: MUX; structure: MUX.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction is enabled. Cleared on overflow. |
| Out | REAL | The selected output of the algorithm. Math status flags are set for this output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| SelectorInv (Status.1) | BOOL | Invalid Selector value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| SelectorInv (Status.1) | output | write | source-label | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/selectlimit/mux_2.html` — SHA-256 `09edfb2a8cb7cbf8125847c40903b994cb59dd00847e2dced70a6dbe5facf964`
  - Instruction Set → selectlimit → Multiplexer (MUX)
- `help/clinset/selectlimit/mux.html` — SHA-256 `6931642a7a4476cc50959bbf8062080a8cf311fa7f15912ab9caf615827fd151`
  - Instruction Set → selectlimit → Multiplexer (MUX)

# Bit Shift Left (BSL)

Logix Designer v38 · instruction

The BSL instruction shifts the specified bits within the Array one position left.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: BSL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array | DINT ARRAY | tag | Array to modify specify the first element where to begin the shift |
| Control | CONTROL | tag | Control structure for the operation |
| Source Bit | BOOL | tag | Bit to shift into the vacated position. |
| Length | DINT | immediate | Number of bits in the array to shift |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Source Bit | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### CONTROL Structure — members (table-3)

Language: RLL; form: instruction; instruction: BSL; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the BSL instruction is enabled. |
| .DN | BOOL | The done bit is set to indicate that bits shifted one position to the left. |
| .UL | BOOL | The unload bit is the instruction’s output. The .UL bit stores the status of the bit that was shifted out of the range of bits. |
| .ER | BOOL | The error bit is set when .LEN &lt; 0. |
| .LEN | DINT | The length specifies the number of array bits to shift. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .UL | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/arrayfileshift/Bit-shift-left--bsl-.html` — SHA-256 `eaa139d8776a6343951ddc93d91a5384e3afe71d4a5dac316ad9afa8ac75ebe2`
  - Instruction Set → arrayfileshift → Bit Shift Left (BSL)

# ASCII Read (ARD)

Logix Designer v34 · instruction

This instruction is compatible with Studio 5000 Logix Emulate controllers only.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-4 |
| FBD | unspecified |  |  |
| ST | instruction | table-3 | table-4 |

## Source syntax

**ST**

```text
ARD(Channel,Destination,SerialPortControl);
```

| ARD argument | Position | Matching source fields |
| --- | --- | --- |
| Channel | 1 | table-2 row 1; table-3 row 1 |
| Destination | 2 | table-2 row 2; table-3 row 2 |
| SerialPortControl | 3 | table-2 row 3; table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: ARD.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |  |
| Destination | String type SINT INT DINT | tag | tag into which the characters are moved (i.e., read): For a string type, enter the name of the tag. For a SINT, INT, or DINT array, enter the first element of the array. | If you want to compare, convert, or manipulate the characters, enter a string type tag. String types are: default STRING data type any new string type you create |
| Serial Port Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |  |
| Serial Port Control Length | DINT | immediate | number of characters to move to the destination (read) | The Serial Port Control Length must be less than or equal to the size of the Destination. If you want to set the Serial Port Control Length equal to the size of the Destination, enter 0. |
| Characters Read | DINT | immediate | 0 | During execution, displays the number of characters in the buffer, including the first set of termination characters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control Length | input | read | derived | not stated | — | — |
| Characters Read | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: ARD.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |  |
| Destination | String type SINT INT DINT | tag | tag into which the characters are moved (i.e., read): For a string type, enter the name of the tag. For a SINT, INT, or DINT array, enter the first element of the array. | If you want to compare, convert, or manipulate the characters, enter a string type tag. String types are: default STRING data type any new string type you create |
| Serial Port Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |  |
| Serial Port Control Length | DINT | immediate | number of characters to move to the destination (read) | The Serial Port Control Length must be less than or equal to the size of the Destination. If you want to set the Serial Port Control Length equal to the size of the Destination, enter 0. |
| Characters Read | DINT | immediate | 0 | During execution, displays the number of characters in the buffer, including the first set of termination characters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control Length | input | read | derived | not stated | — | — |
| Characters Read | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### SERIAL_PORT_CONTROL Structure — members (table-4)

Language: ST; form: instruction; instruction: ARD; structure: SERIAL_PORT_CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the instruction is enabled. |
| .EU | BOOL | The queue bit indicates the instruction entered the ASCII queue. |
| .DN | BOOL | The done bit indicates the instruction is done, but it is asynchronous to the logic scan. |
| .RN | BOOL | The run bit indicates the instruction is executing. |
| .EM | BOOL | The empty bit indicates the instruction is done, but it is synchronous to the logic scan. |
| .ER | BOOL | The error bit indicates when the instruction fails (errors). |
| .FD | BOOL | The found bit does not apply to this instruction. |
| .LEN | DINT | The length indicates the number of characters to move to the destination (i.e., read). |
| .POS | DINT | The position displays the number of characters that were read. |
| .ERROR | DINT | The error contains a hexadecimal value that identifies the cause of an error. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .EU | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .RN | unknown | unknown | unknown | not stated | — | — |
| .EM | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .FD | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |
| .ERROR | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: You can specify the Serial Port Control Length and the Characters Read values by accessing the .LEN and .POS members of the SERIAL_PORT_CONTROL structure, rather than by including the values in the operand list.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14552.htm` — SHA-256 `c691ff48f92a8f8b357dd39feafbfa9e0ec38b4e5867021e0f89236f170258a9`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Read (ARD)
- `19174.htm` — SHA-256 `0a18a1b453603586b7fee23c855fa6385d4021153c1e02e7c877cd6e76eef6b3`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Read (ARD)

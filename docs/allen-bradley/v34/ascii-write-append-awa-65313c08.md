# ASCII Write Append (AWA)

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
AWA(Channel,Source,SerialPortControl);
```

| AWA argument | Position | Matching source fields |
| --- | --- | --- |
| Channel | 1 | table-2 row 1; table-3 row 1 |
| Source | 2 | table-2 row 2; table-3 row 2 |
| SerialPortControl | 3 | table-2 row 3; table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: AWA.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |  |
| Source | String type SINT INT DINT | tag | tag that contains the characters to send For a string type, enter the name of the tag For a SINT, INT, or DINT array, enter the first element of the array. | If you want to compare, convert, or manipulate the characters, enter a string type tag. String types are: default STRING data type any new string type you create |
| Serial Port Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |  |
| Serial Port Control Length | DINT | immediate | number of characters to send | The Serial Port Control Length must be less than or equal to the size of the Source. If you want to set the Serial Port Control Length equal to the number of characters in the Source, enter 0. |
| Characters Sent | DINT | immediate | 0 | During execution, displays the number of characters that were sent. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Source | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control Length | unknown | unknown | unknown | not stated | — | — |
| Characters Sent | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: AWA.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |  |
| Source | String type SINT INT DINT | tag | tag that contains the characters to send For a string type, enter the name of the tag For a SINT, INT, or DINT array, enter the first element of the array. | If you want to compare, convert, or manipulate the characters, enter a string type tag. String types are: default STRING data type any new string type you create |
| Serial Port Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |  |
| Serial Port Control Length | DINT | immediate | number of characters to send | The Serial Port Control Length must be less than or equal to the size of the Source. If you want to set the Serial Port Control Length equal to the number of characters in the Source, enter 0. |
| Characters Sent | DINT | immediate | 0 | During execution, displays the number of characters that were sent. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Source | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control Length | unknown | unknown | unknown | not stated | — | — |
| Characters Sent | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### SERIAL_PORT_CONTROL Structure — members (table-4)

Language: ST; form: instruction; instruction: AWA; structure: SERIAL_PORT_CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the instruction is enabled. |
| .EU | BOOL | The queue bit indicates the instruction entered the ASCII queue. |
| .DN | BOOL | The done bit indicates the instruction is done, but it is asynchronous to the logic scan. |
| .RN | BOOL | The run bit indicates the instruction is executing. |
| .EM | BOOL | The empty bit indicates the instruction is done, but it is synchronous to the logic scan. |
| .ER | BOOL | The error bit indicates when the instruction fails (errors). |
| .FD | BOOL | The found bit does not apply to this instruction. |
| .LEN | DINT | The length indicates the number of characters to send. |
| .POS | DINT | The position displays the number of characters that were sent. |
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

- ST / instruction: You can specify the Serial Port Control Length and the Characters Sent values by accessing the .LEN and .POS members of the SERIAL_PORT_CONTROL structure, rather than by including the values in the operand list.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [ASCII Test for Buffer Line (ABL)](ascii-test-for-buffer-line-abl-d613daee.md)
- [ASCII Chars in Buffer (ACB)](ascii-chars-in-buffer-acb-786ac1dd.md)
- [ASCII Clear Buffer (ACL)](ascii-clear-buffer-acl-4ad5d70b.md)
- [ASCII Handshake Lines (AHL)](ascii-handshake-lines-ahl-198ee4df.md)
- [ASCII Read (ARD)](ascii-read-ard-de2922af.md)
- [ASCII Read Line (ARL)](ascii-read-line-arl-d3935683.md)
- [ASCII Write (AWT)](ascii-write-awt-2facd4b4.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14554.htm` — SHA-256 `fb50188323c28b052ec1e30b4d8631841e9617d74a49e1c9955a7be39a79fc39`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Write Append (AWA)
- `19179.htm` — SHA-256 `35b1145fb6619ea3937473682db0913280a7f1610c6532c3c27b8d323958c308`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Write Append (AWA)

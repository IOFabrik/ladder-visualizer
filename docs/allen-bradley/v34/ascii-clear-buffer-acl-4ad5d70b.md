# ASCII Clear Buffer (ACL)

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
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-3 |  |

## Source syntax

**ST**

```text
ACL(Channel,ClearSerialPortRead,ClearSerialPortWrite);
```

| ACL argument | Position | Matching source fields |
| --- | --- | --- |
| Channel | 1 | table-2 row 1; table-3 row 1 |
| ClearSerialPortRead | 2 | table-2 row 2; table-3 row 2 |
| ClearSerialPortWrite | 3 | table-2 row 3; table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: ACL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |
| Clear Serial Port Read | BOOL | immediate tag | To empty the buffer and remove ARD and ARL instructions from the queue, enter 1. |
| Clear Serial Port Write | BOOL | immediate tag | To remove AWA and AWT instructions from the queue, enter 1. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Clear Serial Port Read | unknown | unknown | unknown | not stated | — | — |
| Clear Serial Port Write | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: ACL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |
| Clear Serial Port Read | BOOL | immediate tag | To empty the buffer and remove ARD and ARL instructions from the queue, enter 1. |
| Clear Serial Port Write | BOOL | immediate tag | To remove AWA and AWT instructions from the queue, enter 1. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Clear Serial Port Read | unknown | unknown | unknown | not stated | — | — |
| Clear Serial Port Write | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [ASCII Test for Buffer Line (ABL)](ascii-test-for-buffer-line-abl-d613daee.md)
- [ASCII Chars in Buffer (ACB)](ascii-chars-in-buffer-acb-786ac1dd.md)
- [ASCII Handshake Lines (AHL)](ascii-handshake-lines-ahl-198ee4df.md)
- [ASCII Read (ARD)](ascii-read-ard-de2922af.md)
- [ASCII Read Line (ARL)](ascii-read-line-arl-d3935683.md)
- [ASCII Write Append (AWA)](ascii-write-append-awa-65313c08.md)
- [ASCII Write (AWT)](ascii-write-awt-2facd4b4.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14559.htm` — SHA-256 `8c891ee332a387c0b9368a1f5897d40fb9b4d8414bb70b389e59cf0f4f96802e`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Clear Buffer (ACL)
- `19164.htm` — SHA-256 `a812f69686e83699663bd9a3b44bdcec3cd05cfa6d769080ac5355a61e88e726`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Clear Buffer (ACL)

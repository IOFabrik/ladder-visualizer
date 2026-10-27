# Equipment Phase External Request (PXRQ)

Logix Designer v34 · instruction

Use the PXRQ instruction to initiate communication with FactoryTalk® Batch software.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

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
| ST | instruction |  | table-3 |

## Source syntax

**ST**

```text
PXRQ (Phase_Instruction, External_Request, Data_Value);
```

| PXRQ argument | Position | Matching source fields |
| --- | --- | --- |
| Phase_Instruction | 1 | table-2 row 1 |
| External_Request | 2 | table-2 row 2 |
| Data_Value | 3 | table-2 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: PXRQ.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Phase Instruction | PHASE_INSTRUCTION | tag | Tag that controls the operation. |
| External Request | request | enumeration value | Type of request. |
| Data Value | DINT | array tag | Parameters of the request. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Phase Instruction | unknown | unknown | unknown | not stated | — | — |
| External Request | unknown | unknown | unknown | not stated | — | — |
| Data Value | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### PHASE_INSTRUCTION Data Type — members (table-3)

Language: ST; form: instruction; instruction: PXRQ.

| If want to: | Then check or set this member: | Data type | Notes | Notes |
| --- | --- | --- | --- | --- |
| Determine if a false-to-true transition caused the instruction to execute | EN | BOOL | Refer to the timing diagram below. | Refer to the timing diagram below. |
| Determine if the request failed | ER | BOOL | Refer to the timing diagram below. To diagnose the error, refer to the ERR and EXERR values. | Refer to the timing diagram below. To diagnose the error, refer to the ERR and EXERR values. |
| Determine if the FactoryTalk Batch software completed its processing of the request | PC | BOOL | Refer to the timing diagram below. | Refer to the timing diagram below. |
| Determine if the FactoryTalk Batch software is processing the request | IP | BOOL | Refer to the timing diagram below. | Refer to the timing diagram below. |
| Determine if the instruction sent the request but FactoryTalk Batch software has not yet acknowledged it | WA | BOOL | Refer to the timing diagram below. WA also = 0 if: The connection times out A network error occurs ABORT = 1 | Refer to the timing diagram below. WA also = 0 if: The connection times out A network error occurs ABORT = 1 |
| Cancel the request | ABORT | BOOL | To abort (cancel) the request, set the ABORT bit = 1. When the controller aborts the instruction: ER = 1 ERR shows the result of the abort | To abort (cancel) the request, set the ABORT bit = 1. When the controller aborts the instruction: ER = 1 ERR shows the result of the abort |
| Diagnose the cause of an error Write logic to respond to specific errors | ERR | INT | If ER = 1, the error code gives diagnostic information. To interpret the error code, see PXRQ Error Codes. | If ER = 1, the error code gives diagnostic information. To interpret the error code, see PXRQ Error Codes. |
| Diagnose the cause of an error Write logic to respond to specific errors | EXERR | INT | If ER = 1, the extended error code gives additional diagnostic information for some errors. To interpret the extended error code, see PXRQ Error Codes. | If ER = 1, the extended error code gives additional diagnostic information for some errors. To interpret the extended error code, see PXRQ Error Codes. |
| Use one member for the various status bits of the tag | STATUS | DINT | For this member: | Use this bit: |
| Use one member for the various status bits of the tag | STATUS | DINT | EN | 31 |
| Use one member for the various status bits of the tag | STATUS | DINT | ER | 28 |
| Use one member for the various status bits of the tag | STATUS | DINT | PC | 27 |
| Use one member for the various status bits of the tag | STATUS | DINT | IP | 26 |
| Use one member for the various status bits of the tag | STATUS | DINT | WA | 25 |
| Use one member for the various status bits of the tag | STATUS | DINT | ABORT | 24 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EN | unknown | unknown | unknown | not stated | — | — |
| ER | unknown | unknown | unknown | not stated | — | — |
| PC | unknown | unknown | unknown | not stated | — | — |
| IP | unknown | unknown | unknown | not stated | — | — |
| WA | unknown | unknown | unknown | not stated | — | — |
| ABORT | unknown | unknown | unknown | not stated | — | — |
| ERR | unknown | unknown | unknown | not stated | — | — |
| EXERR | unknown | unknown | unknown | not stated | — | — |
| STATUS | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram PXRQ instruction.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14477.htm` — SHA-256 `c63738580fd18f9e6662a74ed0a1e4777c4a4afd2dd38ddd8e08dc6828011161`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase External Request (PXRQ)
- `19811.htm` — SHA-256 `2ca5f1c43565c44cc208f16f0688ff48f489705b67e0a3d4420563c120009735`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase External Request (PXRQ)

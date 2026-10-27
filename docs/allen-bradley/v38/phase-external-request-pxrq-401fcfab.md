# Phase External Request (PXRQ)

Logix Designer v38 · instruction

The PXRQ instruction sends a request to FactoryTalk Batch software.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  | table-2 |

## Source syntax

**ST**

```text
PXRQ (Phase_Instruction, External_Request, Data_Value);
```

| PXRQ argument | Position | Matching source fields |
| --- | --- | --- |
| Phase_Instruction | 1 | table-1 row 1 |
| External_Request | 2 | table-1 row 2 |
| Data_Value | 3 | table-1 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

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

<a id="table-2"></a>

### PHASE_INSTRUCTION Data Type — members (table-2)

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

- `help/clinset/equip-phase/phase-external-request--pxrq-.html` — SHA-256 `f9da30c8aa9a66f4edcc032bd806e1560d513580e876da57014b3984b7693ae5`
  - Instruction Set → equip-phase → Phase External Request (PXRQ)

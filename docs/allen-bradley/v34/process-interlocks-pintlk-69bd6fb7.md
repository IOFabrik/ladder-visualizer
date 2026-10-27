# Process Interlocks (PINTLK)

Logix Designer v34 · instruction

The Process Interlocks (PINTLK) instruction collects, or sums up, the interlock conditions that stop or de-energize a running or energized piece of equipment.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-7 |
| FBD | unspecified | table-2 | table-7 |
| ST | instruction | table-2 | table-7 |

## Source syntax

**ST**

```text
PINTLK (PINTLK tag, Ref_IntlkBankSts);
```

| PINTLK argument | Position | Matching source fields |
| --- | --- | --- |
| PINTLK tag | 1 | No documented matching type/role |
| Ref_IntlkBankSts | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PINTLK.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx | P_INTERLOCK | tag | Data structure required for proper operation of instruction. |
| Ref_IntlkBankSts | P_INTERLOCK_BANK_STATUS | tag | Reference interlock bank status. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx | unknown | unknown | unknown | not stated | — | — |
| Ref_IntlkBankSts | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### P_INTERLOCK_BANK_STATUS Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PINTLK; structure: P_INTERLOCK_BANK_STATUS.

| Members | Data Type | Description |
| --- | --- | --- |
| Val_FirstUpIndex | INT | Index number of first up interlock. |
| Val_FirstUpBankID | INT | Bank ID number of first up interlock. |
| Val_BankMap | DINT | Map of interlock banks detected. |
| Val_BankSts | DINT | Map of interlock banks statuses. |
| Inp_Reset | BOOL | 1 = Reset trip and first up. |
| Inp_BypActive | BOOL | 1 = Interlock bypassing is currently active. |
| Inp_LatchDefeat | BOOL | 1 = Do not latch. |
| Inp_Available | BOOL | 1 = Available from preceding equipment. |
| Sts_BankIDError | BOOL | 1 = Duplicate or invalid bank ID. |
| Sts_IntlkOK | BOOL | Interlocks bypassable interlock status (1 = all interlocks OK to energize). |
| Sts_NBIntlkOK | BOOL | Interlocks non-bypassable interlock status (1=all non-bypassable interlocks OK to energize). |
| Sts_IntlkTripInh | BOOL | 1 = Interlock trip inhibit – stops equipment but does not trip. |
| Sts_Available | BOOL | Availability status.(1 = Available). |
| Sts_FirstUpDetect | BOOL | 1=First up interlock detected. |
| Sts_RdyReset | BOOL | 1=A latched interlock (returned to OK) is ready to be reset. |
| Sts_PrevIntlkOK | BOOL | Previous interlocks bypassable interlock status (1 = all interlocks OK to energize). |
| Sts_PrevNBIntlkOK | BOOL | Previous interlocks non-bypassable interlock status (1 = all non-bypassable interlocks OK to energize). |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Val_FirstUpIndex | unknown | unknown | unknown | not stated | — | — |
| Val_FirstUpBankID | unknown | unknown | unknown | not stated | — | — |
| Val_BankMap | unknown | unknown | unknown | not stated | — | — |
| Val_BankSts | unknown | unknown | unknown | not stated | — | — |
| Inp_Reset | unknown | unknown | unknown | not stated | — | — |
| Inp_BypActive | unknown | unknown | unknown | not stated | — | — |
| Inp_LatchDefeat | unknown | unknown | unknown | not stated | — | — |
| Inp_Available | unknown | unknown | unknown | not stated | — | — |
| Sts_BankIDError | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkOK | unknown | unknown | unknown | not stated | — | — |
| Sts_NBIntlkOK | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkTripInh | unknown | unknown | unknown | not stated | — | — |
| Sts_Available | unknown | unknown | unknown | not stated | — | — |
| Sts_FirstUpDetect | unknown | unknown | unknown | not stated | — | — |
| Sts_RdyReset | unknown | unknown | unknown | not stated | — | — |
| Sts_PrevIntlkOK | unknown | unknown | unknown | not stated | — | — |
| Sts_PrevNBIntlkOK | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Configuration Operands
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `375680.htm` — SHA-256 `11cee75e0fab5659cf48182bc9a5cde82112d62fbb9b0b5a31cc0de96372d1bb`
  - Instruction Set → PlantPAx instructions → Process Interlocks (PINTLK)
- `375696.htm` — SHA-256 `30b3de6e1b239202c5ff981ec2e751d9e43c6c79b4278627698acdd78a077433`
  - Instruction Set → PlantPAx instructions → Process Interlocks (PINTLK)
- `375697.htm` — SHA-256 `30b3de6e1b239202c5ff981ec2e751d9e43c6c79b4278627698acdd78a077433`
  - Instruction Set → PlantPAx instructions → Process Interlocks (PINTLK)

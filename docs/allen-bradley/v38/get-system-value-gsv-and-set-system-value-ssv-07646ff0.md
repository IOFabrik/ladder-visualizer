# Get System Value (GSV) and Set System Value (SSV)

Logix Designer v38 · instruction

The GSV/SSV instructions get and set controller system data that is stored in objects.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; These instructions are not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 |  |

This source topic documents `GSV`, `SSV`. Instruction-specific tables retain their labels.

## Source syntax

**ST**

```text
GSV(ClassName,InstanceName,AttributeName,Dest)
```

**ST**

```text
SSV(ClassName,InstanceName,AttributeName,Source)
```

| GSV argument | Position | Matching source fields |
| --- | --- | --- |
| ClassName | 1 | table-1 row 1 |
| InstanceName | 2 | table-1 row 2 |
| AttributeName | 3 | table-1 row 3 |
| Dest | 4 | No documented matching type/role |

| SSV argument | Position | Matching source fields |
| --- | --- | --- |
| ClassName | 1 | table-1 row 1 |
| InstanceName | 2 | table-1 row 2 |
| AttributeName | 3 | table-1 row 3 |
| Source | 4 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: shared or unspecified.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Class name |  | name | The name of object class |
| Instance name |  | name | The name of specific object, when object requires name |
| Attribute name |  | name | The attribute of object The data type depends on the attribute you select |
| Destination (GSV) | SINT INT DINT REAL structure TIME32 TIME DT LDT | tag | The destination for attribute data |
| Source (SSV) | SINT INT DINT REAL structure TIME32 TIME LTIME DT LDT | tag | The tag that contains data you want to copy to the attribute |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Class name | unknown | unknown | unknown | not stated | — | — |
| Instance name | unknown | unknown | unknown | not stated | — | — |
| Attribute name | unknown | unknown | unknown | not stated | — | — |
| Destination (GSV) | output | write | derived | not stated | — | — |
| Source (SSV) | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Class name): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Instance name): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Attribute name): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/input-output/get-system-value--gsv--and-set-system-value--ssv-_2.html` — SHA-256 `74e920587849b2e13c1159e9d6eb30c89c7ef8ffc9cc40e4ee75e609ce87bfe5`
  - Instruction Set → input-output → Get System Value (GSV) and Set System Value (SSV)
- `help/clinset/input-output/get-system-value--gsv--and-set-system-value--ssv-_3.html` — SHA-256 `139f2c02b8be29b2f8a6e4258ed12037127440932f80b30f0baef5c40ad449d1`
  - Instruction Set → input-output → Get System Value (GSV) and Set System Value (SSV)
- `help/clinset/input-output/get-system-value--gsv--and-set-system-value--ssv-_4.html` — SHA-256 `856243ec68239a2d97d625808e8a080873ce64f3ef742ef71f1dd867833d7033`
  - Instruction Set → input-output → Get System Value (GSV) and Set System Value (SSV)
- `help/clinset/input-output/get-system-value--gsv--and-set-system-value--ssv-_5.html` — SHA-256 `848537b8f85bbbd83ef7e7b110540ed48d4cce915ceb3738a4022067f0e43695`
  - Instruction Set → input-output → Get System Value (GSV) and Set System Value (SSV)
- `help/clinset/input-output/get-system-value--gsv--and-set-system-value--ssv-_6.html` — SHA-256 `b159853842424915ed9e2aec948bc2ff04a2df8f9ece77394a018f8b99c87a2b`
  - Instruction Set → input-output → Get System Value (GSV) and Set System Value (SSV)
- `help/clinset/input-output/get-system-value--gsv--and-set-system-value--ssv-.html` — SHA-256 `8bfe2f1cac25a8801adfa4d75ec3bceac8bf2f7a427985feccb9b803cd35e615`
  - Instruction Set → input-output → Get System Value (GSV) and Set System Value (SSV)

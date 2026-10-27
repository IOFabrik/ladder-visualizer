# Get System Value (GSV) and Set System Value (SSV)

Logix Designer v34 · instruction

The GSV/SSV instructions get and set controller system data that is stored in objects.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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

- `14626.htm` — SHA-256 `6ced5d87e42fec364e2f4877af06259a2ab4c7f2ecca58c70bf1cbce3555c162`
  - Instruction Set → Input/Output Instructions → Get System Value (GSV) and Set System Value (SSV)
- `19322.htm` — SHA-256 `4639ed7b7fb3e9d19945ec0b6b2d3b8980dcf661fba9e6ca0ad71c26b5d26165`
  - Instruction Set → Input/Output Instructions → Get System Value (GSV) and Set System Value (SSV)
- `19323.htm` — SHA-256 `cf28f965bd91d280f8be6b52ae7cfb76e1fbb5e5819eb0d0c01f5ba7463eed96`
  - Instruction Set → Input/Output Instructions → Get System Value (GSV) and Set System Value (SSV)
- `19324.htm` — SHA-256 `cf28f965bd91d280f8be6b52ae7cfb76e1fbb5e5819eb0d0c01f5ba7463eed96`
  - Instruction Set → Input/Output Instructions → Get System Value (GSV) and Set System Value (SSV)
- `19325.htm` — SHA-256 `13675d3db49cb3bca4ff2a23e37b8b8f97f8c434ba02b3b0812362f43a885ac8`
  - Instruction Set → Input/Output Instructions → Get System Value (GSV) and Set System Value (SSV)
- `19326.htm` — SHA-256 `cf28f965bd91d280f8be6b52ae7cfb76e1fbb5e5819eb0d0c01f5ba7463eed96`
  - Instruction Set → Input/Output Instructions → Get System Value (GSV) and Set System Value (SSV)

# Message (MSG)

Logix Designer v38 · instruction

The MSG instruction asynchronously reads or writes a block of data to another module on a network.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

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
| ST | instruction | table-2 | table-3 |

## Source syntax

**ST**

```text
MSG(MessageControl);
```

| MSG argument | Position | Matching source fields |
| --- | --- | --- |
| MessageControl | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: MSG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Message | MSG | tag | Message structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Message | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: MSG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Message | MSG | tag | Message structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Message | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### MESSAGE Structure — members (table-3)

Language: ST; form: instruction; instruction: MSG; structure: MESSAGE.

| Mnemonic | Data Type | Description | Description |
| --- | --- | --- | --- |
| .FLAGS | INT | The .FLAGS member provides access to the status members (bits) in one, 16-bit word. | The .FLAGS member provides access to the status members (bits) in one, 16-bit word. |
|  |  | This bit 2 | Is this member .EW |
|  |  | 4 | .ER |
|  |  | 5 | .DN |
|  |  | 6 | .ST |
|  |  | 7 | .EN |
|  |  | 8 | .TO |
|  |  | 9 | .EN_CC |
|  |  | Important: Do not change the EW, ER, DN, or ST bits of the FLAGS member. For example, do not clear the entire FLAGS word. The controller ignores the change and uses the internally-stored values of the bits. | Important: Do not change the EW, ER, DN, or ST bits of the FLAGS member. For example, do not clear the entire FLAGS word. The controller ignores the change and uses the internally-stored values of the bits. |
| .ERR | INT | If the .ER bit is set, the error code word identifies error codes for the MSG instruction. | If the .ER bit is set, the error code word identifies error codes for the MSG instruction. |
| .EXERR | INT | The extended error code word specifies additional error code information for some error codes. | The extended error code word specifies additional error code information for some error codes. |
| .REQ_LEN | INT | The requested length specifies how many words the message instruction will attempt to transfer. | The requested length specifies how many words the message instruction will attempt to transfer. |
| .DN_LEN | INT | The done length identifies how many words actually transferred. | The done length identifies how many words actually transferred. |
| .EW | BOOL | The enable waiting bit is set when the controller detects that a message request has entered the queue. The controller resets the.EW bit when the.ST bit is set. Important: Do not change the EW bit. The controller ignores the change and uses the internally-stored value of the bit. | The enable waiting bit is set when the controller detects that a message request has entered the queue. The controller resets the.EW bit when the.ST bit is set. Important: Do not change the EW bit. The controller ignores the change and uses the internally-stored value of the bit. |
| .ER | BOOL | The error bit is set when the controller detects that a transfer failed. The .ER bit is reset the next time the EnableIn goes from false to true. Important: Do not change the ER bit. The controller ignores the change and uses the internally-stored value of the bit. | The error bit is set when the controller detects that a transfer failed. The .ER bit is reset the next time the EnableIn goes from false to true. Important: Do not change the ER bit. The controller ignores the change and uses the internally-stored value of the bit. |
| .DN | BOOL | The done bit is set when the last packet of the message is successfully transferred. The .DN bit is reset the next time the EnableIn goes from false to true. Important: Do not change the DN bit. The controller ignores the change and uses the internally-stored value of the bit. | The done bit is set when the last packet of the message is successfully transferred. The .DN bit is reset the next time the EnableIn goes from false to true. Important: Do not change the DN bit. The controller ignores the change and uses the internally-stored value of the bit. |
| .ST | BOOL | The start bit is set when the controller begins executing the MSG instruction. The .ST bit is reset when the .DN bit or the .ER bit is set. Important: Do not change the ST bit. The controller ignores the change and uses the internally-stored value of the bit. | The start bit is set when the controller begins executing the MSG instruction. The .ST bit is reset when the .DN bit or the .ER bit is set. Important: Do not change the ST bit. The controller ignores the change and uses the internally-stored value of the bit. |
| .EN | BOOL | The enable bit is set when the EnableIn goes true and remains set until either the .DN bit or the .ER bit is set and the EnableIn is false. If the EnableIn goes false, but the .DN bit and the .ER bit are cleared, the .EN bit remains set. Important: Do not change the EN bit. The controller ignores the change and uses the internally-stored value of the bit. | The enable bit is set when the EnableIn goes true and remains set until either the .DN bit or the .ER bit is set and the EnableIn is false. If the EnableIn goes false, but the .DN bit and the .ER bit are cleared, the .EN bit remains set. Important: Do not change the EN bit. The controller ignores the change and uses the internally-stored value of the bit. |
| .TO | BOOL | If you manually set the .TO bit, the controller stops processing the message and sets the .ER bit. | If you manually set the .TO bit, the controller stops processing the message and sets the .ER bit. |
| .EN_CC | BOOL | The enable cache bit determines how to manage the MSG connection. If you want the controller to maintain the connection (such as when you repeat the same MSG instruction many times), set the .EN_CC bit. If you rarely execute the MSG instruction and have other needs for a controller connection, clear the .EN_CC bit. Connections for MSG instructions going out the serial port are not cached, even if the .EN_CC bit is set. | The enable cache bit determines how to manage the MSG connection. If you want the controller to maintain the connection (such as when you repeat the same MSG instruction many times), set the .EN_CC bit. If you rarely execute the MSG instruction and have other needs for a controller connection, clear the .EN_CC bit. Connections for MSG instructions going out the serial port are not cached, even if the .EN_CC bit is set. |
| .ERR_SRC | SINT | Shows the error path in the Message Configuration dialog. | Shows the error path in the Message Configuration dialog. |
| .DestinationLink | INT | To change the Destination Link of a DH+ or CIP with Source ID message, set this member to the required value. | To change the Destination Link of a DH+ or CIP with Source ID message, set this member to the required value. |
| .DestinationNode | INT | To change the Destination Node of a DH+ or CIP with Source ID message, set this member to the required value. | To change the Destination Node of a DH+ or CIP with Source ID message, set this member to the required value. |
| .SourceLink | INT | To change the Source Link of a DH+ or CIP with Source ID message, set this member to the required value. | To change the Source Link of a DH+ or CIP with Source ID message, set this member to the required value. |
| .Class | INT | To change the Class parameter of a CIP Generic message, set this member to the required value. | To change the Class parameter of a CIP Generic message, set this member to the required value. |
| .Attribute | INT | To change the Attribute parameter of a CIP Generic message, set this member to the required value. | To change the Attribute parameter of a CIP Generic message, set this member to the required value. |
| .Instance | DINT | To change the Instance parameter of a CIP Generic message, set this member to the required value. | To change the Instance parameter of a CIP Generic message, set this member to the required value. |
| .LocalIndex | DINT | If you use an asterisk [*] to designate the element number of the local array, the LocalIndex provides the element number. To change the element number, set this member to the required value. | If you use an asterisk [*] to designate the element number of the local array, the LocalIndex provides the element number. To change the element number, set this member to the required value. |
| .LocalIndex | DINT | If the message: | Then the local array is the: |
| .LocalIndex | DINT | Reads data | Destination element |
| .LocalIndex | DINT | Writes data | Source element |
| .Channel | SINT | To send the message out a different channel of the 1756-DHRIO module, set this member to the required value. Use either the ASCII character A or B. | To send the message out a different channel of the 1756-DHRIO module, set this member to the required value. Use either the ASCII character A or B. |
| .Rack | SINT | To change the rack number for a block transfer message, set this member to the required rack number (octal). | To change the rack number for a block transfer message, set this member to the required rack number (octal). |
| .Group | SINT | To change the group number for a block transfer message, set this member to the required group number (octal). | To change the group number for a block transfer message, set this member to the required group number (octal). |
| .Slot | SINT | To change the slot number for a block transfer message, set this member to the required slot number. | To change the slot number for a block transfer message, set this member to the required slot number. |
| .Slot | SINT | If the message goes over this network: | Then specify the slot number in: |
| .Slot | SINT | Universal remote I/O | octal |
| .Slot | SINT | ControlNet | decimal (0-15) |
| .Path | STRING | To send the message to a different controller, set this member to the new path. Enter the path as hexadecimal values. Omit commas [,] For example, for a path of 1, 0, 2, 42, 1, 3, enter $01$00$02$2A$01$03. To browse to a device and automatically create a portion or all of the new string, right-click a string tag and choose Go to Message Path Editor. | To send the message to a different controller, set this member to the new path. Enter the path as hexadecimal values. Omit commas [,] For example, for a path of 1, 0, 2, 42, 1, 3, enter $01$00$02$2A$01$03. To browse to a device and automatically create a portion or all of the new string, right-click a string tag and choose Go to Message Path Editor. |
| .RemoteIndex | DINT | If you use an asterisk [*] to designate the element number of the remote array, the RemoteIndex provides the element number. To change the element number, set this member to the required value. | If you use an asterisk [*] to designate the element number of the remote array, the RemoteIndex provides the element number. To change the element number, set this member to the required value. |
| .RemoteIndex | DINT | If the message | Then the remote array is the |
| .RemoteIndex | DINT | Reads data | Source element |
| .RemoteIndex | DINT | Writes data | Destination element |
| .RemoteElement | STRING | To specify a different tag or address in the controller to which the message is sent, set this member to the required value. Enter the tag or address as ASCII characters. | To specify a different tag or address in the controller to which the message is sent, set this member to the required value. Enter the tag or address as ASCII characters. |
| .RemoteElement | STRING | If the message | Then the remote array is the |
| .RemoteElement | STRING | Reads data | Source element |
| .RemoteElement | STRING | Writes data | Destination element |
| .UnconnectedTimeout | DINT | The time out for an unconnected message or for making a connection. The default value is 30 seconds. If the message is unconnected, the ER bit turns on if the controller doesn’t get a response within the UnconnectedTimeout time. If the message is connected, the ER bit turns on if the controller doesn’t get a response for making the connection within the UnconnectedTimeout time. | The time out for an unconnected message or for making a connection. The default value is 30 seconds. If the message is unconnected, the ER bit turns on if the controller doesn’t get a response within the UnconnectedTimeout time. If the message is connected, the ER bit turns on if the controller doesn’t get a response for making the connection within the UnconnectedTimeout time. |
| .ConnectionRate | DINT | Time out for a connected message once it has a connection. This time out is for the response from the other device. This time out applies only after the connection is made. The time out = ConnectionRate x TimeoutMultiplier The default ConnectionRate is 7.5 seconds. The default TimeoutMultiplier is 0 (which equates to a multiplication factor of 4). The default time out for connected messages is 30 seconds (7.5 seconds x 4 = 30 seconds). To change the time out, change the ConnectionRate and leave the TimeoutMultiplier at the default value. | Time out for a connected message once it has a connection. This time out is for the response from the other device. This time out applies only after the connection is made. The time out = ConnectionRate x TimeoutMultiplier The default ConnectionRate is 7.5 seconds. The default TimeoutMultiplier is 0 (which equates to a multiplication factor of 4). The default time out for connected messages is 30 seconds (7.5 seconds x 4 = 30 seconds). To change the time out, change the ConnectionRate and leave the TimeoutMultiplier at the default value. |
| .TimeoutMultiplier | SINT | Time out for a connected message once it has a connection. This time out is for the response from the other device. This time out applies only after the connection is made. The time out = ConnectionRate x TimeoutMultiplier The default ConnectionRate is 7.5 seconds. The default TimeoutMultiplier is 0 (which equates to a multiplication factor of 4). The default time out for connected messages is 30 seconds (7.5 seconds x 4 = 30 seconds). To change the time out, change the ConnectionRate and leave the TimeoutMultiplier at the default value. | Time out for a connected message once it has a connection. This time out is for the response from the other device. This time out applies only after the connection is made. The time out = ConnectionRate x TimeoutMultiplier The default ConnectionRate is 7.5 seconds. The default TimeoutMultiplier is 0 (which equates to a multiplication factor of 4). The default time out for connected messages is 30 seconds (7.5 seconds x 4 = 30 seconds). To change the time out, change the ConnectionRate and leave the TimeoutMultiplier at the default value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .FLAGS | unknown | unknown | unknown | not stated | — | — |
| .ERR | unknown | unknown | unknown | not stated | — | — |
| .EXERR | unknown | unknown | unknown | not stated | — | — |
| .REQ_LEN | unknown | unknown | unknown | not stated | — | — |
| .DN_LEN | unknown | unknown | unknown | not stated | — | — |
| .EW | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .ST | unknown | unknown | unknown | not stated | — | — |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .TO | unknown | unknown | unknown | not stated | — | — |
| .EN_CC | unknown | unknown | unknown | not stated | — | — |
| .ERR_SRC | unknown | unknown | unknown | not stated | — | — |
| .DestinationLink | unknown | unknown | unknown | not stated | — | — |
| .DestinationNode | unknown | unknown | unknown | not stated | — | — |
| .SourceLink | unknown | unknown | unknown | not stated | — | — |
| .Class | unknown | unknown | unknown | not stated | — | — |
| .Attribute | unknown | unknown | unknown | not stated | — | — |
| .Instance | unknown | unknown | unknown | not stated | — | — |
| .LocalIndex | unknown | unknown | unknown | not stated | — | — |
| .Channel | unknown | unknown | unknown | not stated | — | — |
| .Rack | unknown | unknown | unknown | not stated | — | — |
| .Group | unknown | unknown | unknown | not stated | — | — |
| .Slot | unknown | unknown | unknown | not stated | — | — |
| .Path | unknown | unknown | unknown | not stated | — | — |
| .RemoteIndex | unknown | unknown | unknown | not stated | — | — |
| .RemoteElement | unknown | unknown | unknown | not stated | — | — |
| .UnconnectedTimeout | unknown | unknown | unknown | not stated | default value is 30 seconds. | — |
| .ConnectionRate | unknown | unknown | unknown | not stated | default ConnectionRate is 7.5 seconds. | — |
| .TimeoutMultiplier | unknown | unknown | unknown | not stated | default ConnectionRate is 7.5 seconds. | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: Use a copy of the bits if you check them in more than one place in your logic. Otherwise, the bits may change during the scan and your logic won’t work as you expect it.
- ST / instruction: One way to make a copy is to use the FLAGS word. Copy the FLAGS word to another tag and check the bits in the copy.
- ST / instruction: DN
- ST / instruction: EN
- ST / instruction: ER
- ST / instruction: EW
- ST / instruction: ST
- ST / instruction: Do not change these bits either by themselves or as part of the FLAGS word. If you do, the controller may have a non-recoverable fault. The controller clears the project from its memory when it has a non-recoverable fault.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/input-output/message--msg-_2.html` — SHA-256 `0da3a3d96797253625d32030eaa6e2d6ba2ea89cf91a0de4bfda4c9de1b06cdd`
  - Instruction Set → input-output → Message (MSG)
- `help/clinset/input-output/message--msg-.html` — SHA-256 `cd847f1b986b1b93bfb5a6913e5fd163ed3e3e51b332995fe2021734706b7012`
  - Instruction Set → input-output → Message (MSG)

using System.Text.Encodings.Web;
using System.Text.Json;
using System.Xml.Linq;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var json = new JsonSerializerOptions { WriteIndented = true, PropertyNameCaseInsensitive = true, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
var cases = JsonSerializer.Deserialize<RoutineCase[]>(File.ReadAllText(Path.Combine(fixture, "source-cases.json")), json)!;
const string skeleton = "<RSLogix5000Content SchemaRevision=\"1.0\" SoftwareRevision=\"34.01\" TargetName=\"Fixture\" TargetType=\"Controller\"><Controller Name=\"Fixture\"><DataTypes/><Modules/><AddOnInstructionDefinitions/><Tags/><Programs/></Controller></RSLogix5000Content>";
const string options = "schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n";
var temporary = Path.Combine(Path.GetTempPath(), "routine-restoration-" + Guid.NewGuid());
Directory.CreateDirectory(temporary);
try {
    var references = new List<object>();
    foreach (var test in cases) {
        var preview = Path.Combine(temporary, test.Id + ".preview");
        var content = Path.Combine(preview, "RSLogix5000Content");
        Directory.CreateDirectory(content);
        File.WriteAllText(Path.Combine(content, "RSLogix5000Content.xml"), skeleton);
        File.WriteAllText(Path.Combine(content, "export-options.yaml"), options);
        foreach (var file in test.Files) {
            var path = Path.Combine(content, file.Path);
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            File.WriteAllText(path, file.Xml);
        }
        var output = Path.Combine(temporary, test.Id + ".L5X");
        var settings = L5xSerializationOptions.LoadFromExplodedDir(preview)!;
        L5xImploder.Implode(output, L5xDefaultConfig.DefaultConfig, PersistenceServiceFactory.Create(settings, preview));
        var document = XDocument.Load(output);
        var routines = test.Files.Where(file => file.Path.Contains("/Routines/")).Select(file => {
            var id = XElement.Parse(file.Xml).Attribute("OracleId")!.Value;
            var root = document.Descendants().Single(element => element.Attribute("OracleId")?.Value == id);
            return new { path = "RSLogix5000Content/" + file.Path, xml = root.ToString(SaveOptions.DisableFormatting) };
        }).ToArray();
        references.Add(new { id = test.Id, routines });
    }
    // Match the checked-in LF-only JSON while retaining exact XML string values.
    File.WriteAllText(Path.Combine(fixture, "reference.json"), JsonSerializer.Serialize(references, json) + "\n");
} finally { Directory.Delete(temporary, true); }

record RoutineFile(string Path, string Xml);
record RoutineCase(string Id, RoutineFile[] Files);

using System.Text.Json;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute module-ordering fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var cases = JsonSerializer.Deserialize<ModuleCase[]>(File.ReadAllText(Path.Combine(fixture, "cases.json")),
    new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
var temporary = Path.Combine(Path.GetTempPath(), "module-oracles-" + Guid.NewGuid());
try
{
    Directory.CreateDirectory(Path.Combine(fixture, "oracles"));
    foreach (var test in cases)
    {
        var preview = Path.Combine(temporary, test.Id + ".preview");
        var content = Path.Combine(preview, "RSLogix5000Content");
        Directory.CreateDirectory(Path.Combine(content, "Modules"));
        File.WriteAllText(Path.Combine(content, "export-options.yaml"), "schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n");
        File.WriteAllText(Path.Combine(content, "RSLogix5000Content.xml"), "<RSLogix5000Content SchemaRevision=\"1.0\" SoftwareRevision=\"34.01\" TargetName=\"Fixture\" TargetType=\"Controller\"><Controller Name=\"Fixture\"><Modules /></Controller></RSLogix5000Content>");
        foreach (var (stem, xml) in test.Files) File.WriteAllText(Path.Combine(content, "Modules", stem + ".xml"), xml);
        var options = L5xSerializationOptions.LoadFromExplodedDir(preview)!;
        L5xImploder.Implode(Path.Combine(fixture, "oracles", test.Id + ".L5X"), L5xDefaultConfig.DefaultConfig,
            PersistenceServiceFactory.Create(options, preview));
    }
}
finally { if (Directory.Exists(temporary)) Directory.Delete(temporary, true); }

record ModuleCase(string Id, Dictionary<string, string> Files);

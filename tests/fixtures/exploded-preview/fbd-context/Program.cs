using System.Security.Cryptography;
using System.Text.Json;
using System.Xml.Linq;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute fbd-context fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var cases = JsonSerializer.Deserialize<FbdCase[]>(File.ReadAllText(Path.Combine(fixture, "cases.json")),
    new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
var temporary = Path.Combine(Path.GetTempPath(), "fbd-context-oracles-" + Guid.NewGuid());
var results = new List<object>();
try
{
    Directory.CreateDirectory(Path.Combine(fixture, "oracles"));
    foreach (var test in cases)
    {
        var preview = Path.Combine(temporary, test.Id + ".preview");
        foreach (var (path, text) in test.Files)
        {
            var output = Path.Combine(preview, path);
            Directory.CreateDirectory(Path.GetDirectoryName(output)!);
            File.WriteAllText(output, text);
        }
        var target = Path.Combine(fixture, "oracles", test.Id + ".L5X");
        var options = L5xSerializationOptions.LoadFromExplodedDir(preview)!;
        L5xImploder.Implode(target, L5xDefaultConfig.DefaultConfig, PersistenceServiceFactory.Create(options, preview));
        var document = XDocument.Load(target);
        var routines = document.Descendants("Routine").Select(routine => new {
            owner = routine.Parent?.Parent?.Attribute("Name")?.Value,
            name = routine.Attribute("Name")?.Value,
            type = routine.Attribute("Type")?.Value,
            sheets = routine.Elements("FBDContent").SelectMany(content => content.Elements("Sheet")).Select(sheet => new {
                number = sheet.Attribute("Number")?.Value,
                elements = sheet.Elements().Select(element => new {
                    kind = element.Name.ToString(),
                    attributes = element.Attributes().ToDictionary(attribute => attribute.Name.ToString(), attribute => attribute.Value)
                }).ToArray()
            }).ToArray()
        }).ToArray();
        results.Add(new { id = test.Id, routines, sha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(target))) });
    }
    File.WriteAllText(Path.Combine(fixture, "native-results.json"), JsonSerializer.Serialize(results,
        new JsonSerializerOptions { WriteIndented = true }) + "\n");
}
finally { if (Directory.Exists(temporary)) Directory.Delete(temporary, true); }

record FbdCase(string Id, Dictionary<string, string> Files);

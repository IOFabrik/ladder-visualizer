using System.Security.Cryptography;
using System.Text.Json;
using System.Xml.Linq;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute structured-text fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var cases = JsonSerializer.Deserialize<StCase[]>(File.ReadAllText(Path.Combine(fixture, "cases.json")),
    new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
var temporary = Path.Combine(Path.GetTempPath(), "st-oracles-" + Guid.NewGuid());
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
        var routines = XDocument.Load(target).Descendants().Where(x => x.Name.LocalName == "Routine")
            .Select(routine => new {
                owner = routine.Parent?.Parent?.Attribute("Name")?.Value,
                name = routine.Attribute("Name")?.Value,
                type = routine.Attribute("Type")?.Value,
                bodies = routine.Elements("STContent").Select(body => new {
                    variant = body.Attribute("OnlineEditType")?.Value,
                    attributes = body.Attributes().ToDictionary(a => a.Name.ToString(), a => a.Value),
                    lines = body.Elements("Line").Select(line => new { number = line.Attribute("Number")?.Value, text = line.Value }).ToArray()
                }).ToArray()
            }).ToArray();
        results.Add(new { id = test.Id, routines, sha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(target))) });
    }
    File.WriteAllText(Path.Combine(fixture, "native-results.json"), JsonSerializer.Serialize(results,
        new JsonSerializerOptions { WriteIndented = true }) + "\n");
}
finally { if (Directory.Exists(temporary)) Directory.Delete(temporary, true); }

record StCase(string Id, Dictionary<string, string> Files);

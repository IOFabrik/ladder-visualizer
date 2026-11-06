using System.Security.Cryptography;
using System.Text.Json;
using System.Xml.Linq;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute aoi-ordering fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var cases = JsonSerializer.Deserialize<OrderCase[]>(File.ReadAllText(Path.Combine(fixture, "cases.json")),
    new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
var temporary = Path.Combine(Path.GetTempPath(), "aoi-order-oracles-" + Guid.NewGuid());
var results = new List<object>();
try
{
    Directory.CreateDirectory(Path.Combine(fixture, "oracles"));
    foreach (var test in cases)
    {
        var preview = Path.Combine(temporary, test.Id + ".preview");
        foreach (var (path, xml) in test.Files)
        {
            var output = Path.Combine(preview, path);
            Directory.CreateDirectory(Path.GetDirectoryName(output)!);
            File.WriteAllText(output, xml);
        }
        var target = Path.Combine(fixture, "oracles", test.Id + ".L5X");
        try
        {
            var options = L5xSerializationOptions.LoadFromExplodedDir(preview)!;
            L5xImploder.Implode(target, L5xDefaultConfig.DefaultConfig, PersistenceServiceFactory.Create(options, preview));
            if (test.Cycle) throw new Exception("Expected native AOI cycle failure: " + test.Id);
            var order = XDocument.Load(target).Root!.Element("Controller")!.Element("AddOnInstructionDefinitions")!
                .Elements().Select(x => x.Attribute("Name")?.Value).ToArray();
            var orderMarkers = XDocument.Load(target).Root!.Element("Controller")!.Element("AddOnInstructionDefinitions")!
                .Elements().Select(x => x.Attribute("Marker")?.Value).ToArray();
            results.Add(new { id = test.Id, order, orderMarkers, sha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(target))) });
        }
        catch (InvalidOperationException error) when (test.Cycle && error.Message.StartsWith("Cyclic dependency detected among add-on instructions:"))
        {
            results.Add(new { id = test.Id, error = error.Message });
        }
    }
    File.WriteAllText(Path.Combine(fixture, "native-results.json"), JsonSerializer.Serialize(results,
        new JsonSerializerOptions { WriteIndented = true }) + "\n");
}
finally { if (Directory.Exists(temporary)) Directory.Delete(temporary, true); }

record OrderCase(string Id, Dictionary<string, string> Files, bool Cycle = false);

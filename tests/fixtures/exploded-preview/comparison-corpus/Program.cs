using System.Security.Cryptography;
using System.Text.Json;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute comparison-corpus fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var producer = typeof(L5xImploder).Assembly.Location;
var producerSha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(producer)));
if (producerSha256 != "c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c")
    throw new InvalidOperationException("The loaded producer does not match the pinned fixture producer.");
var settings = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, WriteIndented = true };
var cases = JsonSerializer.Deserialize<ComparisonCase[]>(File.ReadAllText(Path.Combine(fixture, "cases.json")), settings)!;
var results = new List<object>();
Directory.CreateDirectory(Path.Combine(fixture, "oracles"));
foreach (var item in cases)
{
    foreach (var (side, files) in new[] { ("previous", item.Previous), ("current", item.Current) })
    {
        var temporary = Path.Combine(Path.GetTempPath(), "comparison-corpus-" + Guid.NewGuid());
        try
        {
            foreach (var (path, text) in files)
            {
                var output = Path.Combine(temporary, path);
                Directory.CreateDirectory(Path.GetDirectoryName(output)!);
                File.WriteAllText(output, text);
            }
            var target = Path.Combine(fixture, "oracles", item.Id + "." + side + ".L5X");
            var options = L5xSerializationOptions.LoadFromExplodedDir(temporary)!;
            L5xImploder.Implode(target, L5xDefaultConfig.DefaultConfig, PersistenceServiceFactory.Create(options, temporary));
            results.Add(new { id = item.Id, side, sha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(target))), manifestSha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(Path.Combine(temporary, "manifest.json")))) });
        }
        finally { if (Directory.Exists(temporary)) Directory.Delete(temporary, true); }
    }
}
File.WriteAllText(Path.Combine(fixture, "oracles", "native-results.json"), JsonSerializer.Serialize(new { producerSha256, results }, settings) + "\n");
Console.WriteLine($"Generated {results.Count} native pair sides with producer SHA256 {producerSha256}");
record ComparisonCase(string Id, Dictionary<string, string> Previous, Dictionary<string, string> Current);

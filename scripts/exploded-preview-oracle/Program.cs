using System.Security.Cryptography;
using System.Text.Json;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 2) throw new ArgumentException("Pass native jobs and report paths.");
var settings = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, WriteIndented = true };
var jobs = JsonSerializer.Deserialize<Job[]>(File.ReadAllText(args[0]), settings)!;
var assembly = typeof(L5xImploder).Assembly.Location;
var loadedAssembly = new { path = assembly, sha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(assembly))) };
if (loadedAssembly.sha256 != "c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c")
    throw new InvalidOperationException("The loaded producer assembly differs from the pin.");
var results = new List<object>();
foreach (var job in jobs)
{
    try
    {
        var options = L5xSerializationOptions.LoadFromExplodedDir(job.Input)
            ?? throw new InvalidOperationException("Missing native serialization options.");
        L5xImploder.Implode(job.Output, L5xDefaultConfig.DefaultConfig, PersistenceServiceFactory.Create(options, job.Input));
        results.Add(new { project = job.Project, sha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(job.Output))) });
    }
    catch (Exception error) { results.Add(new { project = job.Project, error = error.ToString() }); }
}
File.WriteAllText(args[1], JsonSerializer.Serialize(new { loadedAssembly, results }, settings) + "\n");
record Job(string Project, string Input, string Output);

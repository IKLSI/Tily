using System.Text.Json;
using Tily.Core.Json;
using Tily.Core.Session;

namespace Tily.Core.Shell;

public sealed class ShellPathsRepository
{
    public const string FileName = "shells.json";

    private readonly string _filePath;

    public ShellPathsRepository(string directory)
    {
        Directory.CreateDirectory(directory);
        _filePath = Path.Combine(directory, FileName);
    }

    public string FilePath => _filePath;

    public ShellPathsModel Load()
    {
        try
        {
            if (!File.Exists(_filePath))
            {
                WriteTemplate();
                return ShellPathsModel.Empty;
            }

            var executables = JsonSerializer.Deserialize(File.ReadAllText(_filePath), SessionRepository.JsonOptions.TypeInfo<Dictionary<string, string>>());
            return new ShellPathsModel(ShellPathsModel.Cleaned(executables ?? []));
        }
        catch (Exception exception) when (exception is JsonException or IOException or UnauthorizedAccessException)
        {
            return ShellPathsModel.Empty;
        }
    }

    public void Save(Dictionary<string, string> executables) => AtomicFile.Write(_filePath, JsonSerializer.Serialize(executables, SessionRepository.JsonOptions.TypeInfo<Dictionary<string, string>>()));

    private void WriteTemplate()
    {
        var defaults = ShellCatalog.Profiles(ShellPathsModel.Empty)
            .Where(profile => profile.Id != ShellCatalog.DefaultShellId)
            .ToDictionary(profile => profile.Id, profile => profile.Executable);
        AtomicFile.Write(_filePath, JsonSerializer.Serialize(defaults, SessionRepository.JsonOptions.TypeInfo<Dictionary<string, string>>()));
    }
}

using System.Text.Json;
using Tily.Core.Json;

namespace Tily.Core.Session;

public sealed class JsonSettingsFile<T> where T : class
{
    private readonly T _default;
    private readonly Func<T, T> _loaded;
    private readonly Func<T, T> _saved;

    public JsonSettingsFile(string directory, string fileName, T defaultValue, Func<T, T>? loaded = null, Func<T, T>? saved = null)
    {
        Directory.CreateDirectory(directory);
        FilePath = Path.Combine(directory, fileName);
        _default = defaultValue;
        _loaded = loaded ?? (settings => settings);
        _saved = saved ?? (settings => settings);
    }

    public string FilePath { get; }

    public void Save(T settings) => AtomicFile.Write(FilePath, JsonSerializer.Serialize(_saved(settings), SessionRepository.JsonOptions.TypeInfo<T>()));

    public T Load()
    {
        try
        {
            if (!File.Exists(FilePath))
            {
                Save(_default);
                return _default;
            }

            return _loaded(JsonSerializer.Deserialize(File.ReadAllText(FilePath), SessionRepository.JsonOptions.TypeInfo<T>()) ?? _default);
        }
        catch (Exception exception) when (exception is JsonException or IOException or UnauthorizedAccessException)
        {
            return _default;
        }
    }
}

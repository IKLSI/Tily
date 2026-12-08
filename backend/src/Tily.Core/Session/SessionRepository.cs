using System.Text.Encodings.Web;
using System.Text.Json;
using Tily.Core.Json;

namespace Tily.Core.Session;

public sealed record SessionLoadResultModel(SessionModel? Session, string? Error);

public sealed class SessionRepository
{
    public static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = true,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull,
        TypeInfoResolver = CoreJsonContext.Default
    };

    public const string PreviousFileName = "session.previous.json";

    private readonly string _filePath;
    private readonly string _previousPath;

    public SessionRepository(string directory)
    {
        Directory.CreateDirectory(directory);
        _filePath = Path.Combine(directory, "session.json");
        _previousPath = Path.Combine(directory, PreviousFileName);
    }

    public string FilePath => _filePath;

    public SessionLoadResultModel Load()
    {
        if (!File.Exists(_filePath))
        {
            return new SessionLoadResultModel(null, null);
        }

        string reason;
        try
        {
            var session = JsonSerializer.Deserialize(File.ReadAllText(_filePath), JsonOptions.TypeInfo<SessionModel>());
            var result = SessionValidator.ValidateAndNormalize(session);
            if (result.IsValid)
            {
                return new SessionLoadResultModel(session, null);
            }

            reason = result.Error ?? "Format de session incorrect.";
        }
        catch (JsonException)
        {
            reason = "JSON illisible.";
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            reason = "Fichier de session illisible.";
        }

        var kept = Quarantine() is { } copy ? $"copie conservée dans {copy}" : $"fichier laissé en place : {_filePath}";
        var previous = LoadPrevious();
        return previous is null
            ? new SessionLoadResultModel(null, $"La session enregistrée était inutilisable ({reason}) ; {kept}. Une session de secours a été ouverte.")
            : new SessionLoadResultModel(previous, $"La session enregistrée était inutilisable ({reason}) ; {kept}. L’avant-dernier enregistrement de la session a été restauré.");
    }

    private string? Quarantine()
    {
        try
        {
            return CorruptedFiles.Quarantine(_filePath);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }

    private void KeepPrevious()
    {
        try
        {
            if (File.Exists(_filePath))
            {
                File.Copy(_filePath, _previousPath, true);
            }
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            return;
        }
    }

    private SessionModel? LoadPrevious()
    {
        try
        {
            var session = File.Exists(_previousPath) ? JsonSerializer.Deserialize(File.ReadAllText(_previousPath), JsonOptions.TypeInfo<SessionModel>()) : null;
            return session is not null && SessionValidator.ValidateAndNormalize(session).IsValid ? session : null;
        }
        catch (Exception exception) when (exception is JsonException or IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }

    public ValidationResultModel Save(SessionModel session)
    {
        var result = SessionValidator.ValidateAndNormalize(session);
        if (!result.IsValid)
        {
            return result;
        }

        KeepPrevious();
        AtomicFile.Write(_filePath, JsonSerializer.Serialize(session, JsonOptions.TypeInfo<SessionModel>()));
        return result;
    }
}

using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Core.Files;
using Tily.Core.Json;
using Tily.Core.Session;

namespace Tily.Core.Agents;

public sealed record PreviewRequestModel(string PaneId, string Path);

public sealed record PreviewRequestFileModel(string? Pane, string? Path);

public sealed class PreviewRequestRepository
{
    private const string DirectoryName = "previews";
    private const string RequestExtension = ".json";
    private const string RequestPattern = "*" + RequestExtension;
    private static readonly JsonSerializerOptions RequestOptions = new() { Encoder = SessionRepository.JsonOptions.Encoder };

    public PreviewRequestRepository(string dataDirectory)
    {
        Directory = System.IO.Path.Combine(dataDirectory, DirectoryName);
    }

    public string Directory { get; }

    public void Submit(string paneId, string path)
    {
        System.IO.Directory.CreateDirectory(Directory);
        var request = new JsonObject { ["pane"] = paneId, ["path"] = path };
        AtomicFile.Write(System.IO.Path.Combine(Directory, $"{paneId}-{Guid.NewGuid():N}{RequestExtension}"), request.ToJsonString(RequestOptions));
    }

    public void Clear()
    {
        if (!System.IO.Directory.Exists(Directory))
        {
            return;
        }

        foreach (var file in System.IO.Directory.EnumerateFiles(Directory))
        {
            AtomicFile.DeleteQuietly(file);
        }
    }

    public IReadOnlyList<PreviewRequestModel> TakeAll()
    {
        if (!System.IO.Directory.Exists(Directory))
        {
            return [];
        }

        var requests = new List<PreviewRequestModel>();
        foreach (var file in new DirectoryInfo(Directory).EnumerateFiles(RequestPattern).OrderBy(file => file.LastWriteTimeUtc).Select(file => file.FullName))
        {
            var request = Read(file);
            AtomicFile.DeleteQuietly(file);
            if (request is not null)
            {
                requests.Add(request);
            }
        }

        return requests;
    }

    private static PreviewRequestModel? Read(string file)
    {
        PreviewRequestFileModel? request;
        try
        {
            request = JsonSerializer.Deserialize(File.ReadAllText(file), SessionRepository.JsonOptions.TypeInfo<PreviewRequestFileModel>());
        }
        catch (Exception exception) when (exception is JsonException or IOException or UnauthorizedAccessException)
        {
            return null;
        }

        if (string.IsNullOrWhiteSpace(request?.Pane) || request.Path is not { } path || !System.IO.Path.IsPathFullyQualified(path) || !File.Exists(path) || PreviewTypes.KindOf(path) != PreviewKind.Html)
        {
            return null;
        }

        return new PreviewRequestModel(request.Pane.Trim(), System.IO.Path.GetFullPath(path));
    }
}

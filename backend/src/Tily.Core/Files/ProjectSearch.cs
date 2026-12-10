using System.Diagnostics;
using System.Text.RegularExpressions;
using Tily.Core.Git;

namespace Tily.Core.Files;

public sealed record ProjectMatchModel(string Path, int Line, int Column, string Text);

public sealed record ProjectSearchModel(string Root, IReadOnlyList<ProjectMatchModel> Matches, bool Truncated);

public sealed record ProjectSearchOptionsModel(bool CaseSensitive, bool WholeWord, bool Regex);

public static class ProjectSearch
{
    public const int MaxMatches = 500;
    public const int MaxLineLength = 300;
    public const int MaxFileBytes = 2 * 1024 * 1024;

    public static readonly TimeSpan GitTimeLimit = TimeSpan.FromSeconds(20);
    public static readonly TimeSpan ScanTimeLimit = TimeSpan.FromSeconds(20);

    public static readonly TimeSpan MatchTimeLimit = TimeSpan.FromSeconds(1);

    private const char FieldSeparator = '\0';
    private const char LineSeparator = '\n';
    private const int GitNoMatchExitCode = 1;
    private const int MaxMatchesPerFile = 100;

    public static ProjectSearchModel Search(GitRunner runner, string folder, string query, ProjectSearchOptionsModel options, CancellationToken cancellation = default)
    {
        if (string.IsNullOrEmpty(query))
        {
            throw new InvalidOperationException("Saisissez un texte à chercher.");
        }

        if (string.IsNullOrWhiteSpace(folder) || !Directory.Exists(folder))
        {
            throw new InvalidOperationException($"Dossier introuvable : {folder}");
        }

        var pattern = Pattern(query, options);
        var location = GitRunner.IsInstalled ? GitRepository.Locate(runner, folder) : null;
        return location is null || options.Regex
            ? Scan(runner, folder, pattern, cancellation)
            : FromGit(runner, location.Root, query, options, pattern, cancellation);
    }

    private static Regex Pattern(string query, ProjectSearchOptionsModel options)
    {
        var source = options.Regex ? query : Regex.Escape(query);
        if (options.WholeWord)
        {
            source = $@"\b(?:{source})\b";
        }

        var flags = RegexOptions.CultureInvariant | (options.CaseSensitive ? RegexOptions.None : RegexOptions.IgnoreCase);
        try
        {
            return new Regex(source, flags, MatchTimeLimit);
        }
        catch (ArgumentException)
        {
            throw new InvalidOperationException("Expression régulière invalide.");
        }
    }

    private static ProjectSearchModel FromGit(GitRunner runner, string root, string query, ProjectSearchOptionsModel options, Regex pattern, CancellationToken cancellation)
    {
        cancellation.ThrowIfCancellationRequested();
        var arguments = new List<string> { "grep", "-n", "-I", "-z", "--no-color", "--untracked", "--exclude-standard", $"--max-count={MaxMatchesPerFile}" };
        if (!options.CaseSensitive)
        {
            arguments.Add("-i");
        }

        if (options.WholeWord)
        {
            arguments.Add("-w");
        }

        arguments.Add("-F");
        arguments.Add("-e");
        arguments.Add(query);
        var output = runner.RunAsync(root, arguments, new GitRunOptionsModel(NeutralLocale: true, LiteralPaths: true, Timeout: GitTimeLimit)).GetAwaiter().GetResult();
        cancellation.ThrowIfCancellationRequested();
        if (output.ExitCode == GitNoMatchExitCode)
        {
            return new ProjectSearchModel(root, [], false);
        }

        if (!output.Succeeded)
        {
            throw new InvalidOperationException("Recherche dans le dépôt impossible.");
        }

        var matches = new List<ProjectMatchModel>();
        foreach (var entry in output.Output.Split(LineSeparator, StringSplitOptions.RemoveEmptyEntries))
        {
            if (matches.Count >= MaxMatches)
            {
                return new ProjectSearchModel(root, matches, true);
            }

            if (Parse(entry, pattern) is { } match)
            {
                matches.Add(match);
            }
        }

        return new ProjectSearchModel(root, matches, false);
    }

    private static ProjectMatchModel? Parse(string entry, Regex pattern)
    {
        var first = entry.IndexOf(FieldSeparator);
        var second = first < 0 ? -1 : entry.IndexOf(FieldSeparator, first + 1);
        if (second < 0 || !int.TryParse(entry.AsSpan(first + 1, second - first - 1), out var line))
        {
            return null;
        }

        var path = entry[..first].Replace('/', Path.DirectorySeparatorChar);
        return Match(path, line, entry[(second + 1)..].TrimEnd('\r'), pattern);
    }

    private static ProjectMatchModel Match(string path, int line, string text, Regex pattern)
    {
        var column = 1;
        try
        {
            var found = pattern.Match(text);
            column = found.Success ? found.Index + 1 : 1;
        }
        catch (RegexMatchTimeoutException)
        {
        }

        var shown = text.Length > MaxLineLength ? text[..MaxLineLength] : text;
        return new ProjectMatchModel(path, line, column, shown);
    }

    private static ProjectSearchModel Scan(GitRunner runner, string folder, Regex pattern, CancellationToken cancellation)
    {
        var listing = ProjectFiles.List(runner, folder, cancellation: cancellation);
        var matches = new List<ProjectMatchModel>();
        var clock = Stopwatch.StartNew();
        foreach (var file in listing.Files)
        {
            cancellation.ThrowIfCancellationRequested();
            if (clock.Elapsed >= ScanTimeLimit || !ScanFile(listing.Root, file, pattern, matches))
            {
                return new ProjectSearchModel(listing.Root, matches, true);
            }
        }

        return new ProjectSearchModel(listing.Root, matches, listing.Truncated);
    }

    private static bool ScanFile(string root, string file, Regex pattern, List<ProjectMatchModel> matches)
    {
        var text = ReadText(Path.Combine(root, file));
        if (text is null)
        {
            return true;
        }

        var number = 0;
        foreach (var line in text.Split(LineSeparator))
        {
            number++;
            if (!IsMatch(pattern, line))
            {
                continue;
            }

            if (matches.Count >= MaxMatches)
            {
                return false;
            }

            matches.Add(Match(file, number, line.TrimEnd('\r'), pattern));
        }

        return true;
    }

    private static bool IsMatch(Regex pattern, string line)
    {
        try
        {
            return pattern.IsMatch(line);
        }
        catch (RegexMatchTimeoutException)
        {
            return false;
        }
    }

    private static string? ReadText(string path)
    {
        try
        {
            var info = new FileInfo(path);
            if (!info.Exists || info.Length > MaxFileBytes)
            {
                return null;
            }

            return TextDecoding.Decode(File.ReadAllBytes(path))?.Text;
        }
        catch (Exception exception) when (exception is UnauthorizedAccessException or IOException)
        {
            return null;
        }
    }
}

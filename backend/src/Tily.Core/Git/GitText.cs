namespace Tily.Core.Git;

public static class GitText
{
    public const char FieldSeparator = '\u001f';

    public static string Count(int count, string singular, string plural) => $"{count} {(count is 0 or 1 ? singular : plural)}";

    public static string[] Lines(string text) => text.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    public static string JoinFilled(params string[] parts) => string.Join('\n', parts.Where(part => part.Trim().Length > 0));
}

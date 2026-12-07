namespace Tily.Core.Git;

public sealed record GitCommitFieldsModel(string Sha, IReadOnlyList<string> Parents, string Author, string Email, long Date, string Message);

public static class GitCommitFields
{
    private const int FieldCount = 6;

    public static string Format(string message) => $"--format=%H%x1f%P%x1f%an%x1f%ae%x1f%at%x1f{message}";

    public static GitCommitFieldsModel? Parse(string record)
    {
        var fields = record.Split(GitText.FieldSeparator, FieldCount);
        return fields.Length < FieldCount
            ? null
            : new GitCommitFieldsModel(fields[0], GitHistoryReader.Parents(fields[1]), fields[2], fields[3], long.TryParse(fields[4], out var date) ? date : 0, fields[5]);
    }
}
